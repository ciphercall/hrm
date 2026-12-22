<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;

use App\Http\Requests\LeaveRequest;
use App\Http\Resources\LeaveResource;
use App\Models\EmployeeFacility;
use App\Models\Leave;
use App\Models\LeaveType;
use App\Models\UserActivity;
use App\Pcns\Events as PcnsEvents;
use App\Pcns\Outbox as PcnsOutbox;
use App\Traits\EnforcesMobileEmployeeScope;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpParser\Node\Stmt\TryCatch;

class LeaveController extends Controller
{
  use EnforcesMobileEmployeeScope;
  use SectorFilter;

  public function index(Request $request)
  {
    if ($denied = $this->denyIfEmployeeScopeMismatch($request)) {
      return $denied;
    }

    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $employeeId = $this->resolveScopedEmployeeId($request) ?? $request->employeeId ?? null;
    $leaveTypeId = $request->leaveTypeId ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;

    $query = Leave::query();
    $query = $this->sectorLeaveFilter($query);

    // Filter by employeeId
    if ($employeeId) {
      $query->where('employeeId', $employeeId);
    }
    // Filter by leaveTypeId
    if ($leaveTypeId) {
      $query->where('leaveTypeId', $leaveTypeId);
    }

    // Filter by Date range
   if ($startDate && $endDate) {
        $query->where('startDate', '<=', $endDate)
              ->where('endDate', '>=', $startDate);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch leaves with eager loading of related data
    if ($query) {
      $leaves = $query->latest()->paginate(100);
    } else {
      $leaves =  Leave::latest()->paginate(100);
    }


    // Check if any leaves found
    if ($leaves->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the LeaveResource to transform the data
    $transformedLeaves = LeaveResource::collection($leaves);

    // Return paginated leaves transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedLeaves
    ], 200);
  }
//   public function store(LeaveRequest $request)
//   {
//     try {
//       $employeeFacility = EmployeeFacility::where('employeeId', $request->employeeId)->first();
//       if (!$employeeFacility) {
//         return response()->json([
//           'message' => 'Employee does not have facility!!',
//         ], 200);
//       }

//       $leaveType = LeaveType::where('id', $request->leaveTypeId)->first();
//       $duration = Carbon::parse($request->endDate)->diffInDays(Carbon::parse($request->startDate)) + 1;
//       $duration = $leaveType->isPaid ? $duration : 0;

//       if ($duration > 0) {
//         $svc = new \App\Services\LeaveService();
//         $res = $svc->beforeLeaveCreate($request->employeeId, $request->startDate, $request->endDate);

//         $warn = $res['warn'];
//         $msg = $res['msg'];
//         $svc->stopWhenWarn($warn, $msg, $request->override);
//       }

//       $leave = new Leave();
//       $leave->fill($request->all());
//       if ($request->hasFile('document')) {
//         $fileName = auth()->id() . '_' . time() . '.' . $request->document->extension();
//         $request->document->move(public_path('document'), $fileName);
//         $leave->document = $fileName;
//       }
//       $leave->crBy = auth()->id();
//       $leave->status = 'pending';
//       $leave->save();
//       $userActivity = UserActivity::create([
//         'user_id' => auth()->user()->id,
//         'module_name' => 'Leave',
//         'message' => 'New Leave created successfully',
//         'module_details' => json_encode([
//           'employeeId' => $leave->employeeId,
//           'leaveTypeId' => $leave->leaveTypeId,
//           'startDate' => $leave->startDate,
//           'endDate' => $leave->endDate,
//           'reason' => $leave->reason,
//         ]),
//       ]);
//       return response()->json([
//         'message' => 'Leave created successfully',
//         'data' => new LeaveResource($leave),
//       ], 200);
//     } catch (\Exception $e) {
//       return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
//     }
//   }

// with validation
public function store(LeaveRequest $request)
{
  try {
    if ($denied = $this->denyIfEmployeeScopeMismatch($request)) {
      return $denied;
    }

    $ownId = $this->authenticatedEmployeeId();
    if (! $this->isHrOrAdmin() && $ownId !== null) {
      $request->merge(['employeeId' => $ownId]);
    }

    $employeeFacility = EmployeeFacility::where('employeeId', $request->employeeId)->first();
    if (!$employeeFacility) {
      return response()->json([
        'message' => 'Employee does not have facility!!',
      ], 200);
    }

     // Check if leave already exists within the date range
     $existingLeave = Leave::where('employeeId', $request->employeeId)
     ->where(function ($query) use ($request) {
         $query->whereBetween('startDate', [$request->startDate, $request->endDate])
               ->orWhereBetween('endDate', [$request->startDate, $request->endDate])
               ->orWhere(function ($q) use ($request) {
                   $q->where('startDate', '<=', $request->startDate)
                     ->where('endDate', '>=', $request->endDate);
               });
     })
     ->exists();

 if ($existingLeave) {
     return response()->json([
         'message' => 'Employee already has a leave within this date range!',
     ], 400);
 }

    $leaveType = LeaveType::where('id', $request->leaveTypeId)->first();
    $duration = Carbon::parse($request->endDate)->diffInDays(Carbon::parse($request->startDate)) + 1;
    $duration = $leaveType->isPaid ? $duration : 0;

    if ($duration > 0) {
      $svc = new \App\Services\LeaveService();
      $res = $svc->beforeLeaveCreate($request->employeeId, $request->startDate, $request->endDate);

      $warn = $res['warn'];
      $msg = $res['msg'];
      $svc->stopWhenWarn($warn, $msg, $request->override);
    }

    $leave = new Leave();
    $leave->fill($request->all());
    if ($request->hasFile('document')) {
      $fileName = auth()->id() . '_' . time() . '.' . $request->document->extension();
      $request->document->move(public_path('document'), $fileName);
      $leave->document = $fileName;
    }
    $leave->crBy = auth()->id();
    $leave->status = 'pending';
    // The PCNS outbox row commits or rolls back together with the leave.
    DB::transaction(function () use ($leave) {
      $leave->save();
      $record = PcnsEvents::leave($leave->id);
      if ($record) {
        PcnsOutbox::emit(PcnsEvents::app().'.leave.submitted', $record);
      }
    });
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Leave',
      'message' => 'New Leave created successfully',
      'module_details' => json_encode([
        'employeeId' => $leave->employeeId,
        'leaveTypeId' => $leave->leaveTypeId,
        'startDate' => $leave->startDate,
        'endDate' => $leave->endDate,
        'reason' => $leave->reason,
      ]),
    ]);
    return response()->json([
      'message' => 'Leave created successfully',
      'data' => new LeaveResource($leave),
    ], 200);
  } catch (\Exception $e) {
    return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
  }
}

  public function increaseLeave(Request $request) {
    try {
      $svc = new \App\Services\LeaveIncrementService();
      $message = $svc->incrementLeave($request->desLcMap);

      return response()->json([
        'message' => $message
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }


  public function show($id)
  {
    $leave = Leave::find($id);
    if (!$leave) {
      return response()->json(['message' => 'Leave not found'], 404);
    }
    return new LeaveResource($leave);
  }

  public function update(LeaveRequest $request, $id)
  {
    $leave = Leave::findOrFail($id);
    if (!$leave) {
      return response()->json(['message' => 'Leave not found'], 404);
    }
    if ($request->hasFile('document')) {
      $fileName = auth()->id() . '_' . time() . '.' . $request->document->extension();
      $request->document->move(public_path('document'), $fileName);
      $leave->update(['document' => $fileName]);
    }

    $crBy = $leave->crBy;
    $appBy = $leave->appBy;

    $leave->update($request->except(['token', 'document']));

    $leave->crBy = $crBy;
    $leave->appBy = $appBy;
    $leave->status = 'pending';
    $leave->save();


    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Leave',
      'message' => 'Leave Updated Successfully!',
    ]);
    return response()->json([
      'message' => 'Leave updated successfully',
      'data' => new leaveResource($leave),
    ], 200);
  }

  private function leaveDuration($leave)
  {
    if (!$leave) return 0;
    return Carbon::parse($leave->endDate)->diffInDays(Carbon::parse($leave->startDate)) + 1;
  }


// public function statusUpdate(Request $request, $id)
// {
//     $leave = Leave::with('leaveType')->find($id);
//     $duration = $this->leaveDuration($leave);



//     $facility = EmployeeFacility::where('employeeId', $leave->employeeId)->first();

//     if ($facility->tLeave <= 0 || $duration > $facility->tLeave) {
//         $excessLeave = $facility->tLeave - $duration;
//     } else {
//         if ($leave->leaveType->isPaid) {
//             $facility->tLeave -= $excessLeave;
//         }
//     }
//     // dd($excessLeave);

//     $facility->update();

//     $leave->status = $request->status;
//     $leave->appBy = auth()->id();
//     $leave->update();

//     return response()->json([
//         'message' => 'Leave status changed successfully',
//     ], 200);
// }
public function statusUpdateOLD(Request $request, $id)
{

    $leave = Leave::with('leaveType')->find($id);

    $duration = $this->leaveDuration($leave);

    $facility = EmployeeFacility::where('employeeId', $leave->employeeId)->first();

    if ($request->status === 'approved') {
        if ($facility->tLeave <= 0 || $duration > $facility->tLeave) {
            $excessLeave = $duration - $facility->tLeave;

            $facility->tLeave = -$excessLeave;
        } else {
            if ($leave->leaveType->isPaid) {
                $facility->tLeave -= $duration;
            }
        }
        $facility->update();
    }

    $leave->status = $request->status;
    $leave->appBy = auth()->id();
    $leave->update();

    return response()->json([
        'message' => 'Leave status changed successfully',
    ], 200);
}

public function statusUpdate(Request $request, $id)
{
    $request->validate([
        'status' => 'required|string|in:approved,pending,declined,rejected',
    ]);

    app(\App\Services\NewLeave\LeaveStatusService::class)
        ->changeStatus((int)$id, $request->status, auth()->id());

    return response()->json([
        'message' => 'Leave status changed successfully',
    ], 200);
}

  public function destroy($id)
  {
    $leave = Leave::find($id);
    if (!$leave) {
      return response()->json(['message' => 'Leave not found'], 404);
    }
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Leave',
      'message' => 'Leave Deleted Successfully!',
    ]);
    $leave->delete();
    return response()->json([
      'message' => 'Leave deleted successfully',
    ], 200);
  }
}
