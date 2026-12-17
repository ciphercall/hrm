<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TerminationRequest;
use App\Http\Resources\TerminationResource;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\Termination;
use App\Models\User;
use App\Models\UserActivity;
use App\Services\ZKTeco\EmployeeDeviceSyncNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpParser\Node\Stmt\TryCatch;

class TerminationController extends Controller
{

  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $employeeId = $request->employeeId ?? null;
    $sectorId = $request->sectorId ?? null;
    $terminationType = $request->terminationType ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;

    $query = Termination::query();

    // Filter by employeeId
    if ($employeeId) {
      $query->where('employeeId', $employeeId);
    }

     // Filter by sectorId
     if ($sectorId) {
        $query->where('sectorId', $sectorId);
      }

    // Filter by terminationType
    if ($terminationType) {
      $query->where('terminationType', $terminationType);
    }


    // Filter by terminationDate range
    if ($startDate && $endDate) {
      $query->whereBetween('terminationDate', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch terminations with eager loading of related data
    if ($query) {
      $terminations = $query->latest()->paginate(100);
    } else {
      $terminations =  Termination::latest()->paginate(100);
    }


    // Check if any terminations found
    if ($terminations->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the TerminationResource to transform the data
    $transformedTerminations = TerminationResource::collection($terminations);

    // Return paginated terminations transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedTerminations
    ], 200);
  }

  public function store(TerminationRequest $request)
  {
    $termination = new Termination();
    $termination->fill($request->all());
    if ($request->hasFile('attachment')) {
      $fileName = auth()->id() . '_' . time() . '.' . $request->attachment->extension();
      $request->attachment->move(public_path('attachment'), $fileName);
      $termination->attachment = $fileName;
    }
    $termination->crBy = auth()->id();
    $termination->status = 'pending';

    $termination->save();
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Termination',
      'message' => 'New Termination created successfully',
      'module_details' => json_encode([
        'employeeId' => $termination->employeeId,
        'terminationType' => $termination->terminationType,
        'noticeDate' => $termination->noticeDate,
        'terminationDate' => $termination->terminationDate,
        'note' => $termination->note,
      ]),
    ]);
    return response()->json([
      'message' => 'Termination created successfully',
      'data' => new TerminationResource($termination),
    ], 200);
  }


  public function show($id)
  {
    $termination = Termination::find($id);
    if (!$termination) {
      return response()->json(['message' => 'Termination not found'], 404);
    }
    return new TerminationResource($termination);
  }


  public function update(TerminationRequest $request, $id)
  {
    $termination = Termination::findOrFail($id);
    if (!$termination) {
      return response()->json(['message' => 'Termination not found'], 404);
    }
    if ($request->hasFile('attachment')) {
      $fileName = auth()->id() . '_' . time() . '.' . $request->attachment->extension();
      $request->attachment->move(public_path('attachment'), $fileName);
      $termination->update(['attachment' => $fileName]);
    }
    $termination->update($request->except(['token', 'attachment']));
    $termination->status='pending';
    $termination->save();

    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Termination',
      'message' => 'Termination Updated Successfully!',
    ]);
    return response()->json([
      'message' => 'Termination updated successfully',
      'data' => new TerminationResource($termination),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    DB::beginTransaction();
    try {
      $termination = Termination::find($id);
      $termination->status = $request->status;
      $termination->appBy = auth()->id();
      $termination->update();

      $employeeId = $termination->employeeId;

      if (strtolower($request->status) == 'approved') {
        $facility = EmployeeFacility::where('employeeId', $employeeId)->first();
        $employee = Employee::findOrFail($employeeId);
        $user = User::where('employeeId', $employeeId)->first();

        $facility->status = 'inactive';
        $facility->update();

        $employee->status = 'terminated';
        $employee->update();

        if ($user) {
          $user->status = 0;
          $user->update();
        }
      }

      // Commit the transaction
      DB::commit();

      // The employee is now terminated: remove them from every device. Done
      // after the commit so a device problem can never roll the termination
      // back; each device's outcome goes back to the UI as a toast.
      $deviceSync = null;
      if (strtolower((string) $request->status) == 'approved' && isset($employee)) {
        try {
          $deviceSync = app(EmployeeDeviceSyncNotifier::class)
            ->notify($employee, EmployeeDeviceSyncNotifier::EVENT_TERMINATED);
        } catch (\Throwable $e) {
          Log::warning('employee_device_sync.notify_failed', [
            'employee_id' => $employee->id,
            'event' => EmployeeDeviceSyncNotifier::EVENT_TERMINATED,
            'error' => $e->getMessage(),
          ]);
        }
      }

      $response = ['message' => 'Termination Status change successfully'];
      if ($deviceSync !== null) {
        $response['device_sync'] = $deviceSync;
      }

      return response()->json($response, 200);
    } catch (\Exception $e) {
      DB::rollBack();

      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }


  public function destroy($id)
  {
    $termination = Termination::find($id);
    if (!$termination) {
      return response()->json(['message' => 'Termination not found'], 404);
    }
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Termination',
      'message' => 'Termination Deleted Successfully!',
    ]);
    $termination->delete();
    return response()->json([
      'message' => 'Termination deleted successfully',
    ], 200);
  }
}
