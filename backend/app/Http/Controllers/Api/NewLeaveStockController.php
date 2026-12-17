<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewLeaveStockRequest;
use App\Http\Resources\NewLeaveStockResource;
use App\Models\NewLeaveStock;
use App\Models\EmployeeFacility;
use App\Traits\EnforcesMobileEmployeeScope;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class NewLeaveStockController extends Controller
{
    use EnforcesMobileEmployeeScope;

    public function index(Request $r)
    {
        if ($denied = $this->denyIfEmployeeScopeMismatch($r)) {
            return $denied;
        }

        $employeeId = $this->resolveScopedEmployeeId($r) ?? $r->employeeId;

        // Attandance_App balance call sends only employeeId (+ limit); the web
        // leave-stock index always sends page/year/type params, so this branch
        // never affects it.
        if ($employeeId && $this->isMobileBalanceRequest($r)) {
            return $this->mobileFacilityBalanceResponse((int) $employeeId);
        }

        $q = NewLeaveStock::query()->with([
            'newLeaveType',
            'newLeaveYear',
            'employee',
        ]);

        if ($employeeId) {
            $q->where('employeeId', $employeeId);
        }
        if ($r->newLeaveYearId) $q->where('newLeaveYearId', $r->newLeaveYearId);
        if ($r->newLeaveTypeId) $q->where('newLeaveTypeId', $r->newLeaveTypeId);

        if ($r->from && $r->to) $q->whereBetween('lastUpdated', [$r->from, $r->to]);
        elseif ($r->lastUpdated) $q->whereDate('lastUpdated', $r->lastUpdated);

        $rows = $q->latest('id')->paginate((int)($r->limit ?? 50));

        return NewLeaveStockResource::collection($rows)->additional([
        'meta' => [
            'total' => $rows->total(),
            'current_page' => $rows->currentPage(),
            'last_page' => $rows->lastPage(),
            'per_page' => $rows->perPage(),
        ],
        ]);
    }

    private function isMobileBalanceRequest(Request $r): bool
    {
        return !$r->has('page')
            && !$r->has('newLeaveYearId')
            && !$r->has('newLeaveTypeId')
            && !$r->has('from')
            && !$r->has('to')
            && !$r->has('lastUpdated');
    }

    private function mobileFacilityBalanceResponse(int $employeeId)
    {
        // Same row selection the approval flow uses (LeaveStatusService):
        // first employee_facilities row by id for the employee.
        $facility = EmployeeFacility::query()
            ->with('employee')
            ->where('employeeId', $employeeId)
            ->first();

        $meta = [
            'current_page' => 1,
            'last_page' => 1,
            'per_page' => 50,
        ];

        if (!$facility || blank($facility->tLeave)) {
            return response()->json([
                'data' => [],
                'links' => ['first' => null, 'last' => null, 'prev' => null, 'next' => null],
                'meta' => $meta + ['from' => null, 'to' => null, 'total' => 0],
            ]);
        }

        $tLeave = (float) $facility->tLeave;

        return response()->json([
            'data' => [[
                'id' => $facility->id,
                'newLeaveTypeId' => null,
                'employee' => [
                    'id' => $facility->employee?->id,
                    'emp_id' => $facility->employee?->emp_id,
                    'first_name' => $facility->employee?->first_name,
                    'last_name' => $facility->employee?->last_name,
                ],
                'newLeaveYear' => ['id' => null, 'year' => null],
                'newLeaveType' => ['id' => null, 'code' => null, 'leaveName' => 'Total leave'],
                'earned' => $tLeave,
                'used' => 0.0,
                'adjusted' => 0.0,
                'balance' => $tLeave,
                'lastUpdated' => $facility->updated_at?->format('Y-m-d'),
                'created_at' => $facility->created_at?->format('Y-m-d H:i:s'),
                'updated_at' => $facility->updated_at?->format('Y-m-d H:i:s'),
            ]],
            'links' => ['first' => null, 'last' => null, 'prev' => null, 'next' => null],
            'meta' => $meta + ['from' => 1, 'to' => 1, 'total' => 1],
        ]);
    }



    // public function store(NewLeaveStockRequest $r)
    // {
    // $earned   = (float)($r->earned ?? 0);
    // $used     = (float)($r->used ?? 0);
    // $adjusted = (float)($r->adjusted ?? 0);

    // $balance  = isset($r->balance) ? (float)$r->balance : ($earned - $used + $adjusted);

    // $row = NewLeaveStock::create([
    //     'employeeId'     => $r->employeeId,
    //     'newLeaveYearId' => $r->newLeaveYearId,
    //     'newLeaveTypeId' => $r->newLeaveTypeId,
    //     'earned'         => $earned,
    //     'used'           => $used,
    //     'adjusted'       => $adjusted,
    //     'balance'        => $balance,
    //     'lastUpdated'    => $r->lastUpdated ?? Carbon::today()->format('Y-m-d'),
    // ]);

    // return (new NewLeaveStockResource($row))
    //     ->response()->setStatusCode(201);
    // }


    public function show($id)
    {
      $row = NewLeaveStock::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);
      return new NewLeaveStockResource($row);
    }


//     public function update(NewLeaveStockRequest $r, $id)
//   {
//     $row = NewLeaveStock::find($id);
//     if (!$row) return response()->json(['message' => 'Not found'], 404);

//     $earned   = isset($r->earned) ? (float)$r->earned : (float)$row->earned;
//     $used     = isset($r->used) ? (float)$r->used : (float)$row->used;
//     $adjusted = isset($r->adjusted) ? (float)$r->adjusted : (float)$row->adjusted;

//     $balance  = isset($r->balance)
//       ? (float)$r->balance
//       : ($earned - $used + $adjusted);

//     $row->update([
//       'employeeId'     => $r->employeeId ?? $row->employeeId,
//       'newLeaveYearId' => $r->newLeaveYearId ?? $row->newLeaveYearId,
//       'newLeaveTypeId' => $r->newLeaveTypeId ?? $row->newLeaveTypeId,
//       'earned'         => $earned,
//       'used'           => $used,
//       'adjusted'       => $adjusted,
//       'balance'        => $balance,
//       'lastUpdated'    => $r->lastUpdated ?? Carbon::today()->format('Y-m-d'),
//     ]);

//     return new NewLeaveStockResource($row->fresh());
//   }


//   public function destroy($id)
//   {
//     $row = NewLeaveStock::find($id);
//     if (!$row) return response()->json(['message' => 'Not found'], 404);

//     $row->delete();
//     return response()->json(['success' => true]);
//   }


  public function bulkUpsert(Request $r)
  {
    $stocks = $r->stocks ?? [];
    if (!is_array($stocks) || !count($stocks)) {
      return response()->json(['message' => 'stocks required'], 422);
    }

    $now = Carbon::now();
    $today = Carbon::today()->format('Y-m-d');

    $rows = array_map(function($s) use ($now, $today) {
      $earned   = (float)($s['earned'] ?? 0);
      $used     = (float)($s['used'] ?? 0);
      $adjusted = (float)($s['adjusted'] ?? 0);

      $balance  = array_key_exists('balance', $s)
        ? (float)$s['balance']
        : ($earned - $used + $adjusted);

      return [
        'employeeId'     => $s['employeeId'] ?? null,
        'newLeaveYearId' => $s['newLeaveYearId'] ?? null,
        'newLeaveTypeId' => $s['newLeaveTypeId'] ?? null,
        'earned'         => $earned,
        'used'           => $used,
        'adjusted'       => $adjusted,
        'balance'        => $balance,
        'lastUpdated'    => $s['lastUpdated'] ?? $today,
        'created_at'     => $now,
        'updated_at'     => $now,
        'deleted_at'     => null,
      ];
    }, $stocks);

    DB::table('new_leave_stocks')->upsert(
      $rows,
      ['employeeId','newLeaveYearId','newLeaveTypeId'],
      ['earned','used','adjusted','balance','lastUpdated','updated_at']
    );

    return response()->json(['success' => true, 'count' => count($rows)]);
  }


}