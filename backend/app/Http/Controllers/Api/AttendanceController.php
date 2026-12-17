<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AttendanceRequest;
use App\Http\Resources\AttendanceResource;
use App\Models\Attendance;
use App\Models\EmployeeFacility;
use App\Models\Holiday;
use App\Models\Shift;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use PhpParser\Node\Stmt\TryCatch;
use App\Services\AttendanceService;
use Illuminate\Support\Facades\Auth;
use App\Services\AttendanceDualWriteService;
use App\Services\Attendance\SingleEmployeeDailyAttendanceService;
use App\Services\Attendance\TeamAttendanceDetailsService;

class AttendanceController extends Controller
{
  use SectorFilter;

  public function index(Request $request)
  {
    $oneMonthAgo = now()->subMonth()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $shiftId = $request->shiftId ?? null;
    $sectorId = $request->sectorId ?? null;
    $startDate = $request->startDate ?? null;
    $endDate = $request->endDate ?? null;

    $startDate = $request->input('startDate', $oneMonthAgo);
    $endDate = $request->input('endDate', $today);

    $startDate  = $startDate ?? $oneMonthAgo;
    $endDate  = $endDate ?? $today;

    $query = Attendance::query();
    $query = $this->applySectorFilter($query);

    $countQuery = Attendance::query();
    $countQuery = $this->applySectorFilter($countQuery);

    if ($shiftId) {
      $query->where('shiftId', $shiftId);
      $countQuery->where('shiftId', $shiftId);
    }

    if ($sectorId) {
      $query->where('sectorId', $sectorId);
      $countQuery->where('sectorId', $sectorId);
    }

    if ($startDate && $endDate) {
      $query->whereBetween('date', [$startDate, $endDate]);
      $countQuery->whereBetween('date', [$startDate, $endDate]);
    }

    $attendances = [];
    $totalCount = $countQuery->count();

    $limit = $totalCount > 30 ? 30 : $totalCount;

    if ($query) {
      $attendances = $query->latest()->paginate($limit);
    } else {
      $attendances = Attendance::with(['shift', 'sector'])->latest()->paginate($limit);
    }

    if ($attendances->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    $resList = AttendanceResource::collection($attendances);

    return response()->json([
      'data' => $resList,
      'totalCount' => $totalCount
    ], 200);
  }

  public function attendanceCountByDays()
  {

    $query = Attendance::query();
    $query = $this->applySectorFilter($query);
    $attendances = $query->join('sectors', 'attendances.sectorId', '=', 'sectors.id')
      ->join('shifts', 'attendances.shiftId', '=', 'shifts.id')
      ->whereDate('date', today())
      ->select('attendances.id', 'sectors.name as sectorName', 'shifts.shiftName', 'presentCount', 'absentCount', 'leaveCount', 'holidayCount')
      ->get();

    return response()->json([
      'data' => $attendances
    ], 200);
  }

  public function leaveCountByDays()
  {
    $query = Attendance::query();
    $query = $this->applySectorFilter($query);
    $query->whereDate('date', today());
    $attendances = $query->with('sector', 'shift')->select('id', 'sectorId', 'shiftId', 'leaveCount')->get();
    $transformedAttendances = $attendances->map(function ($attendance) {
      return [
        'id' => $attendance->id,
        'sectorId' => $attendance->sectorId,
        'sectorName' => $attendance->sector->name ?? 'null',
        'shiftId' => $attendance->shiftId,
        'shiftName' => $attendance->shift->shiftName ?? 'null',
        'leaveCount' => $attendance->leaveCount
      ];
    });

    return response()->json([
      'data' => $transformedAttendances
    ], 200);
  }

  public function storeold(AttendanceRequest $request)
  {
    $exists = Attendance::query()
      ->where('sectorId', $request->sectorId)
      ->where('shiftId', $request->shiftId)
      ->where('date', $request->date)
      ->whereIn('status', ['Approved', 'approved', 'pending', 'Pending'])
      ->first();


    if ($exists) {
      return response()->json([
        'message' => 'Already exists!',
      ], 400);
    }

    $attendance = new Attendance();
    $attendance->sectorId = $request->sectorId;
    $attendance->shiftId = $request->shiftId;
    $attendance->holidayCount = $request->holidayCount;
    $attendance->presentCount = $request->presentCount;
    $attendance->absentCount = $request->absentCount;
    $attendance->leaveCount = $request->leaveCount;
    $attendance->date = $request->date;
    $attendance->status = 'pending';
    $attendance->attendance = json_encode($request->attendance);
    $attendance->crBy = Auth::id();
    $attendance->save();
    return response()->json([
      'message' => 'Attendance created successfully',
      'data' => new AttendanceResource($attendance),
    ], 200);
  }
  public function store(AttendanceRequest $request, AttendanceDualWriteService $dual)
  {
    $exists = Attendance::query()
      ->where('sectorId', $request->sectorId)
      ->where('shiftId', $request->shiftId)
      ->where('date', $request->date)
      ->whereIn('status', ['Approved', 'approved', 'pending', 'Pending'])
      ->first();

    if ($exists) {
      return response()->json(['message' => 'Already exists!'], 400);
    }

    $old = $dual->createBoth($request->all(), Auth::id());

    return response()->json([
      'message' => 'Attendance created successfully',
      'data' => new AttendanceResource($old),
    ], 200);
  }
  public function update(Request $request, $id, AttendanceDualWriteService $dual)
  {
    try {
      $sectorId = $request->input('sectorId');
      $date     = $request->input('date');

      if (!$sectorId || !$date) {
        return response()->json(['message' => 'sectorId and date are required'], 400);
      }

      $month = Carbon::parse($date)->format('Y-n');

      $payrollExists = DB::table('payrolls')
        ->where('sectorId', $sectorId)
        ->where('month', $month)
        ->exists();

      if ($payrollExists) {
        return response()->json([
          'message' => "Cannot update attendance. Payroll already created for sector ID: $sectorId and month: $month.",
        ], 400);
      }

      $attendance = Attendance::find($id);
      if (!$attendance) {
        return response()->json(['message' => 'Attendance not found'], 404);
      }

      // ✅ recommended: approved lock
      if (strtolower((string)$attendance->status) === 'approved') {
        return response()->json(['message' => 'Approved attendance cannot be updated.'], 422);
      }

      // optional: avoid duplicate on update (sector/shift/date change)
      $dup = Attendance::query()
        ->where('id', '!=', $id)
        ->where('sectorId', $sectorId)
        ->where('shiftId', $request->input('shiftId'))
        ->where('date', $date)
        ->whereIn('status', ['Approved', 'approved', 'pending', 'Pending'])
        ->exists();

      if ($dup) {
        return response()->json(['message' => 'Already exists for this sector/shift/date!'], 400);
      }

      $old = $dual->updateBoth($attendance, $request->all());

      return response()->json([
        'message' => 'Attendance updated successfully',
        'data' => new AttendanceResource($old),
      ], 200);

    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred!', 500);
    }
  }

  public function upsert(AttendanceRequest $request, AttendanceDualWriteService $dual)
  {
    $existing = Attendance::query()
      ->where('sectorId', $request->sectorId)
      ->where('shiftId', $request->shiftId)
      ->where('date', $request->date)
      ->whereIn('status', ['Approved', 'approved', 'pending', 'Pending'])
      ->first();

    if ($existing) {
      return $this->update($request, $existing->id, $dual);
    }

    return $this->store($request, $dual);
  }

  public function show(string $id)
  {
    $attendance = Attendance::find($id);
    if (!$attendance) {
      return response()->json(['message' => 'Attendance not found'], 404);
    }

    return new AttendanceResource($attendance);
  }



  public function updateOLD(Request $request, $id)
  {
      try {
          // Extract sectorId and date from the request
          $sectorId = $request->input('sectorId');
          $date = $request->input('date');

          // Ensure both sectorId and date are provided
          if (!$sectorId || !$date) {
              return response()->json(['message' => 'sectorId and date are required'], 400);
          }

          // Extract the month in the format 'Y-n' from the date
          $month = Carbon::parse($date)->format('Y-n');

          // Check if payroll exists for the given sector and month
          $payrollExists = DB::table('payrolls')
              ->where('sectorId', $sectorId)
              ->where('month', $month)
              ->exists();

          if ($payrollExists) {
              return response()->json([
                  'message' => "Cannot update attendance. Payroll already created for sector ID: $sectorId and month: $month.",
              ], 400);
          }

          // Find the attendance record by ID
          $attendance = Attendance::find($id);
          if (!$attendance) {
              return response()->json(['message' => 'Attendance not found'], 404);
          }

          // Update attendance fields
          $attendance->sectorId = $sectorId;
          $attendance->shiftId = $request->input('shiftId');
          $attendance->holidayCount = $request->input('holidayCount');
          $attendance->presentCount = $request->input('presentCount');
          $attendance->absentCount = $request->input('absentCount');
          $attendance->leaveCount = $request->input('leaveCount');
          $attendance->date = $date;
          $attendance->status = 'pending';
          $attendance->attendance = json_encode($request->input('attendance'));
          $attendance->save();

          return response()->json([
              'message' => 'Attendance updated successfully',
              'data' => new AttendanceResource($attendance),
          ], 200);
      } catch (\Exception $e) {
          return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred!', 500);
      }
  }


  public function searchByEmpId(Request $request)
  {
    $attendanceData = Attendance::all();
    $getData = [];
    foreach ($attendanceData as $attendance) {
      $attendanceDataArray = json_decode($attendance->attendance, true);
      if (isset($attendanceDataArray[$request->employee_id])) {
        $getData[] = $attendanceDataArray[$request->employee_id];
      } else {
        return "data not found";
      }
    }

    return response()->json([
      'message' => 'Successfully',
      'data' => $getData,
    ], 200);
  }


  public function searchBySectorIdDate(Request $request)
  {
    $month = $request->month;
    $sectorId = $request->sectorId;

    $attendanceData = Attendance::where('sectorId', $sectorId)
      ->whereYear('date', '=', Carbon::parse($month)->year)
      ->whereMonth('date', '=', Carbon::parse($month)->month)
      ->get();

    if ($attendanceData->isEmpty()) {
      return response()->json(['message' => 'Data not found'], 404);
    }

    return response()->json([
      'message' => 'Get Data Successfully',
      'data' => AttendanceResource::collection($attendanceData),
    ]);
  }

  public function searchBySectorIdShiftIdDate(Request $request)
  {
    $attendanceData = Attendance::where('sectorId', $request->sectorId)
      ->orWhere('shiftId', $request->shiftId)
      ->orWhere('date', $request->date)
      ->get();

    if ($attendanceData->isEmpty()) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    $attendanceDataArray = [];

    foreach ($attendanceData as $attendance) {
      $sectorId = $attendance->sectorId;
      $shiftId = $attendance->shiftId;
      $date = $attendance->date;
      $attendanceDataArray[] = json_decode($attendance->attendance, true);
    }

    return response()->json([
      'message' => 'Successfully',
      'data' => ['sectorId' => $sectorId, 'shiftId' => $shiftId, 'date' => $date, 'attendance' => $attendanceDataArray],
    ]);
  }

  public function searchByEmployeeIdMonth(Request $request)
  {
    try {
      $date = $request->month;
      $employeeId = $request->employeeId;
      $attendanceData = Attendance::whereMonth('date', $date)->get();
      if ($attendanceData->isEmpty()) {
        return response()->json([
          'message' => 'Data not found for the specified month.',
        ], 404);
      }
      $getData = [];
      foreach ($attendanceData as $attendance) {
        $attendanceDataArray = json_decode($attendance->attendance, true);

        if (isset($attendanceDataArray[$employeeId])) {
          $getData[] = $attendanceDataArray[$employeeId];
        } else {
          return 'no attendance found';
        }
      }
      if (empty($getData)) {
        return response()->json([
          'message' => 'Data not found for the specified employee on the given date.',
        ], 404);
      }
      return response()->json([
        'message' => 'Successfully Get data.',
        'data' => [
          'employeeId' => $employeeId,
          'month' => $date,
          'attendanceData' => $getData,
        ],
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred while processing the request.', 500);
    }
  }

  public function searchByEmployeeIdStartDateEndDate(Request $request)
  {
    try {
      $employeeId = $request->employeeId;
      $startDate = $request->startdate;
      $endDate = $request->enddate;
      $attendanceData = Attendance::whereBetween('date', [$startDate, $endDate])->get();
      if ($attendanceData->isEmpty()) {
        return response()->json(['message' => 'Data not found for the specified date range'], 404);
      }
      $result = [];
      foreach ($attendanceData as $attendance) {
        $sectorId = $attendance->sectorId;
        $shiftId = $attendance->shiftId;
        $date = $attendance->date;
        $attendanceDataArray = json_decode($attendance->attendance, true);
        if (isset($attendanceDataArray[$employeeId])) {
          $getData = $attendanceDataArray[$employeeId];
          $result[] = [
            'message' => 'Successfully',
            'employeeId' => $employeeId,
            'data' => [
              'date' => $date,
              'sectorId' => $sectorId,
              'shiftId' => $shiftId,
              'attendance' => $getData,
            ],
          ];
        } else {
          return response()->json(['message' => 'Data not found for the specified employee and date'], 404);
        }
      }
      return response()->json($result, 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred while processing the request.', 500);
    }
  }


  public function searchBySectorIdShiftIdStartDateEndDate(Request $request)
  {
    try {
      $oneMonthAgo = now()->subMonth()->format('Y-m-d');
      $today = today()->format('Y-m-d');

      $sectorId = $request->input('sectorId', null);
      $shiftId = $request->input('shiftId', null);
      $startDate = $request->input('startDate', $oneMonthAgo);
      $endDate = $request->input('endDate', $today);

      if ($startDate == '') {
        $startDate = $oneMonthAgo;
      }

      if ($endDate == '') {
        $endDate = $today;
      }

      $attendanceQuery = Attendance::with(['shift', 'sector'])
        ->whereBetween('date', [$startDate, $endDate]);

      if (!is_null($sectorId)) {
        $attendanceQuery = $attendanceQuery->where('sectorId', $sectorId);

        if (!is_null($shiftId)) {
          $attendanceQuery = $attendanceQuery->where('shiftId', $shiftId);
        }
      }

      $attendanceData = $attendanceQuery->get();


      if ($attendanceData->isEmpty()) {
        return response()->json(['message' => 'No attendance found', 'start' => $startDate, 'end' => $endDate, 'sector' => $sectorId, 'shiftId' => $shiftId], 404);
      }

      //            foreach ($attendanceData as $record) {
      //                $record->attendance = json_decode($record->attendance, true);
      //            }

      return response()->json([
        'message' => 'Attendance retrieved successfully',
        'data' => AttendanceResource::collection($attendanceData),
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred while processing the request.', 500);
    }
  }

  private function isHoliday($date)
  {
    try {
      $holiday = Holiday::query()
        ->where('endDate', '>=', $date)
        ->where('startDate', '<=', $date)
        ->whereIn('status', ['approved', 'Approved'])
        ->first();

      return $holiday ? true : false;
    } catch (\Exception $e) {
      throw $e;
    }
  }

  public function statusUpdateOLD(Request $request, $id, AttendanceDualWriteService $dual)
  {
    try {
      $attendance = Attendance::with(['sector'])->find($id);
      if (!$attendance) {
        return response()->json(['message' => 'Attendance not found'], 404);
      }

      $reqStatus = (string)$request->status;
      $newStatus = strtolower($reqStatus);

      // ✅ side-effects runs ONLY on pending->approved transition
      $sideEffects = function ($att) {

        // ====== 1) decode OLD JSON ======
        $rows = json_decode($att->attendance, true);
        if (!is_array($rows)) $rows = [];
        $isFarm = ($att->sector && (int)$att->sector->isFarm === 1);
        foreach ($rows as $item) {
          $empId = (int)($item['employeeId'] ?? 0);
          if (!$empId) continue;

          $type = strtolower(trim((string)($item['attendanceType'] ?? '')));

          // ✅ only Present gets CompOff
          if ($type !== 'present' && $type !== 'p') continue;

          // latest facility (sector/department/company)
          $facility = EmployeeFacility::query()
            ->where('employeeId', $empId)
            ->whereNull('deleted_at')
            ->orderByDesc('id')
            ->first();

          if (!$facility) continue;

          $companyId = (int)($facility->companyId ?? 3);
          $sectorId  = (int)($facility->sectorId ?? $att->sectorId);
          $deptId    = (int)($facility->departmentId ?? 0);

          // ✅ holiday must be approved for THIS employee (dept-6 special rule)
          if (!$this->isHolidayApprovedByRuleForEmployee($att->date, $deptId)) {
            continue;
          }
          if (!$isFarm) {
            $facility->tLeave = ((int)($facility->tLeave ?? 0)) + 1;
            $facility->save();
          }
          // ✅ your CompOff rule:
          // holiday day + (sector=1 OR dept != 6)
          if (!($sectorId === 1 || $deptId !== 6)) {
            continue;
          }

          // ✅ credit CompOff +1 (stock + ledger) - idempotent
          $this->creditCompOffOnce($empId, $companyId, $att->date, (int)$att->id);
        }

        // ✅ keep your existing leave adjustment call
        $svc = new \App\Services\AttendanceService();
        $svc->adjustLeaveCount($att->date, $att->sectorId);
      };

      $dual->updateStatusBoth(
        $attendance,
        $reqStatus,
        auth()->id(),
        ($newStatus === 'approved') ? $sideEffects : null
      );

      return response()->json([
        'message' => 'Attendance status Update successfully!',
      ], 200);

    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }
  public function statusUpdate(Request $request, $id, AttendanceDualWriteService $dual)
  {
    try {
      $attendance = Attendance::with(['sector'])->find($id);
      if (!$attendance) {
        return response()->json(['message' => 'Attendance not found'], 404);
      }

      $reqStatus = (string)$request->status;
      $newStatus = strtolower($reqStatus);

      // ✅ side-effects runs ONLY on pending->approved transition
      $sideEffects = function ($att) {

        // ====== 1) decode OLD JSON ======
        $rows = json_decode($att->attendance, true);
        if (!is_array($rows)) $rows = [];

        // ✅ OLD behaviour: non-farm only (আপনার পুরানো কোডে ছিল)
        $isFarm = ($att->sector && (int)$att->sector->isFarm === 1);

        foreach ($rows as $item) {
          $empId = (int)($item['employeeId'] ?? 0);
          if (!$empId) continue;

          $type = strtolower(trim((string)($item['attendanceType'] ?? '')));

          // ✅ only Present
          if ($type !== 'present' && $type !== 'p') continue;

          // latest facility (sector/department/company)
          $facility = EmployeeFacility::query()
            ->where('employeeId', $empId)
            ->whereNull('deleted_at')
            ->orderByDesc('id')
            ->first();

          if (!$facility) continue;

          $companyId = (int)($facility->companyId ?? 3);
          $sectorId  = (int)($facility->sectorId ?? $att->sectorId);
          $deptId    = (int)($facility->departmentId ?? 0);

          // ✅ holiday must be approved for THIS employee (dept-6 special rule)
          if (!$this->isHolidayApprovedByRuleForEmployee($att->date, $deptId)) {
            continue;
          }

          /**
           * ✅ ✅ এখানে আপনার OLD block add করা হলো:
           * present + holiday হলে EmployeeFacility.tLeave + 1
           * (পুরানো কোড অনুযায়ী non-farm only)
           */
          if (!$isFarm) {
            $facility->tLeave = ((int)($facility->tLeave ?? 0)) + 1;
            $facility->save();
          }

          // ✅ your existing CompOff rule (unchanged):
          // holiday day + (sector=1 OR dept != 6)
          if (!($sectorId === 1 || $deptId !== 6)) {
            continue;
          }

          // ✅ credit CompOff +1 (stock + ledger) - idempotent
          $this->creditCompOffOnce($empId, $companyId, $att->date, (int)$att->id);
        }

        // ✅ keep your existing leave adjustment call
        $svc = new \App\Services\AttendanceService();
        $svc->adjustLeaveCount($att->date, $att->sectorId);
      };

      $dual->updateStatusBoth(
        $attendance,
        $reqStatus,
        auth()->id(),
        ($newStatus === 'approved') ? $sideEffects : null
      );

      return response()->json([
        'message' => 'Attendance status Update successfully!',
      ], 200);

    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }

  /**
   * ✅ Holiday rule:
   * - depHoliday=6 => only dept 6 employee
   * - depHoliday != 6 (or null/0/other) => all employees
   */
  private function isHolidayApprovedByRuleForEmployee(string $date, int $employeeDeptId): bool
  {
    return \App\Models\Holiday::query()
      ->whereNull('deleted_at')
      ->where('status', 'approved')
      ->whereDate('startDate', '<=', $date)
      ->whereDate('endDate', '>=', $date)
      ->where(function ($q) use ($employeeDeptId) {
        $q->whereNull('depHoliday')
          ->orWhere('depHoliday', 0)
          ->orWhere('depHoliday', '!=', 6);

        if ($employeeDeptId === 6) {
          $q->orWhere('depHoliday', 6);
        }
      })
      ->exists();
  }

  /**
   * ✅ CompOff +1 => new_leave_stocks + new_leave_ledgers (no duplicate)
   */
  private function creditCompOffOnce(int $employeeId, int $companyId, string $date, int $refAttendanceId): void
  {
    $date = \Carbon\Carbon::parse($date)->toDateString();

    $year = \App\Models\NewLeaveYear::query()
      ->whereNull('deleted_at')
      ->where('companyId', $companyId)
      ->whereDate('startDate', '<=', $date)
      ->whereDate('endDate', '>=', $date)
      ->first();

    if (!$year) return;

    // ✅ your CompOff newLeaveTypeId
    $typeId = 4;

    // ⚠️ trxType value: use CREDIT or CR based on your enum
    $TRX_CREDIT = 'compoff_earn';

    $already = \App\Models\NewLeaveLedger::query()
      ->where('employeeId', $employeeId)
      ->where('newLeaveYearId', $year->id)
      ->where('newLeaveTypeId', $typeId)
      ->whereDate('trxDate', $date)
      ->where('trxType', $TRX_CREDIT)
      ->where('refTable', 'HOLIDAY_COMOFF')
      ->where('refId', $refAttendanceId)
      ->exists();

    if ($already) return;

    $stock = \App\Models\NewLeaveStock::query()
      ->where('employeeId', $employeeId)
      ->where('newLeaveYearId', $year->id)
      ->where('newLeaveTypeId', $typeId)
      ->lockForUpdate()
      ->first();

    if (!$stock) {
      $stock = \App\Models\NewLeaveStock::create([
        'employeeId' => $employeeId,
        'newLeaveYearId' => $year->id,
        'newLeaveTypeId' => $typeId,
        'earned' => 0,
        'used' => 0,
        'adjusted' => 0,
        'balance' => 0,
        'lastUpdated' => $date,
      ]);
      $stock->refresh();
    }

    $stock->earned  = (float)$stock->earned + 1;
    $stock->balance = (float)$stock->balance + 1;
    $stock->lastUpdated = $date;
    $stock->save();

    \App\Models\NewLeaveLedger::create([
      'employeeId' => $employeeId,
      'newLeaveYearId' => $year->id,
      'newLeaveTypeId' => $typeId,
      'trxDate' => $date,
      'trxType' => $TRX_CREDIT,      // ✅ CREDIT বা CR
      'days' => 1,
      'refTable' => 'HOLIDAY_COMOFF',
      'refId' => $refAttendanceId,
      'note' => 'CompOff +1 (Approved holiday + Present)',
    ]);
  }

  public function validateOnLoad(Request $request)
  {
    try {
      // Take sectorId and date
      $sectorId = $request->sectorId;
      $shiftId = $request->shiftId;
      $date = $request->date;

      // Check if any previous pending attendance exists
      $query1 = Attendance::query()
        ->where('date', '<', $date)
        ->where('sectorId', $sectorId)
        ->where('status', 'pending');

      $query2 = Attendance::query()
        ->where('date', '=', $date)
        ->where('sectorId', $sectorId)
        ->whereIn('status', ['approved', 'pending']);

      $hasPrevPending = $query1->exists();
      if ($hasPrevPending) {
        return response()->json([
          'message' => 'Has previous attendance pending'
        ], 400);
      }

      $hasToday = $query2->exists();
      if ($hasToday) {
        return response()->json([
          'message' => 'Today\'s attendance already exists'
        ], 400);
      }

      $svc = new \App\Services\AttendanceService();
      $isValid = $svc->validatePreviousDate($sectorId, $shiftId, $date);

      if (!$isValid) {
        return response()->json([
          'message' => 'You cannot create attendance for this date!',
          'date' => $request->date
        ], 400);
      }

      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }


  public function destroy($id)
  {
    $attendance = Attendance::find($id);
    if (!$attendance) {
      return response()->json(['message' => 'Attendance not found'], 404);
    }
    $attendance->delete();
    return response()->json([
      'message' => 'Attendance deleted successfully',
    ], 200);
  }

  public function getDefaultDate(Request $request)
  {
    $svc = new \App\Services\AttendanceService();
    $date = $svc->defaultAttendanceDate($request->sectorId, $request->shiftId);

    return response()->json([
      'message' => 'Success!',
      'data' => $date
    ], 200);
  }

  public function employeeTrackOLD(Request $request) {
    try {
      $from = $request->from;
      $to = $request->to;
      $employeeId = $request->employeeId;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\Attendance\EmployeeTrackService();
      $data = $svc->trackWithRange($from, $to, $employeeId, $sectorId);

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error!', 500);
    }
  }
  public function employeeTrack(Request $request)
  {
      try {
          // Validate request
          $validated = $request->validate([
              'from' => 'required|date',
              'to' => 'required|date',
              'employeeId' => 'required|integer|exists:employees,id',
              'sectorId' => 'required|integer|exists:sectors,id',
          ]);

          $from = Carbon::parse($validated['from']);
          $to = Carbon::parse($validated['to']);
          $employeeId = $validated['employeeId'];
          $sectorId = $validated['sectorId'];

          // Extract month from the 'from' date for payroll validation
          $month = $from->format('Y-n');

          // Check if a payroll record exists for the given sector, employee, and month
          $payrollExists = DB::table('payrolls')
            //   ->where('employeeId', $employeeId)
              ->where('sectorId', $sectorId)
              ->where('month', $month)
              ->exists();
        //   dd( $payrollExists);

          if ($payrollExists) {
              return response()->json([
                  'message' => "Payroll already created for sector ID: $sectorId, employee ID: $employeeId, and month: $month. Cannot proceed.",
              ], 400);
          }

          // Proceed with employee tracking logic
          $svc = new \App\Services\Attendance\EmployeeTrackService();
          $data = $svc->trackWithRange($from->toDateString(), $to->toDateString(), $employeeId, $sectorId);

          return response()->json([
              'message' => 'Success!',
              'data' => $data,
          ], 200);
      } catch (\Illuminate\Validation\ValidationException $e) {
          return response()->json([
              'message' => 'Validation failed!',
              'errors' => $e->errors(),
          ], 422);
      } catch (\Exception $e) {
          return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred!', 500);
      }
  }

  /**
   * Daily in/out, working minutes, and late minutes for one employee (detail rows + optional raw-log enrichment).
   */
  public function singleEmployeeAttendanceDetails(Request $request)
  {
    try {
      $validated = $request->validate([
        'employee_id' => 'required|integer|exists:employees,id',
        'start_date' => 'required|date',
        'end_date' => 'required|date|after_or_equal:start_date',
        'sector_id' => 'nullable|integer|exists:sectors,id',
      ]);

      $employeeId = (int) $validated['employee_id'];
      $sectorId = isset($validated['sector_id']) ? (int) $validated['sector_id'] : null;

      $facilityQuery = EmployeeFacility::query()->where('employeeId', $employeeId);
      if ($sectorId !== null) {
        $facilityQuery->where('sectorId', $sectorId);
      }
      $facilityQuery = $this->applySectorFilter($facilityQuery);

      if (! $facilityQuery->exists()) {
        return response()->json([
          'message' => 'No facility found for this employee in your accessible sectors.',
        ], 403);
      }

      $svc = app(SingleEmployeeDailyAttendanceService::class);
      $payload = $svc->build(
        $validated['start_date'],
        $validated['end_date'],
        $employeeId,
        $sectorId
      );

      return response()->json([
        'message' => 'Success!',
        'data' => $payload,
      ], 200);
    } catch (\Illuminate\Validation\ValidationException $e) {
      return response()->json([
        'message' => 'Validation failed!',
        'errors' => $e->errors(),
      ], 422);
    } catch (\InvalidArgumentException $e) {
      return \App\Support\ApiError::from($e, 'VALIDATION_FAILED', 'The submitted data is invalid.', 422);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred!', 500);
    }
  }

  /**
   * Team grid: all accessible employees (optional sector / employee filter) with daily rows + dynamic late.
   */
  public function teamAttendanceDetails(Request $request)
  {
    try {
      $validated = $request->validate([
        'start_date' => 'required|date',
        'end_date' => 'required|date|after_or_equal:start_date',
        'sector_id' => 'nullable|integer|exists:sectors,id',
        'employee_ids' => 'nullable',
        'office_start' => 'nullable|string|max:8',
        'office_end' => 'nullable|string|max:8',
        'tolerance_minutes' => 'nullable|integer|min:0|max:720',
        'page' => 'nullable|integer|min:1',
        'per_page' => 'nullable|integer|min:1|max:'.TeamAttendanceDetailsService::MAX_EMPLOYEES,
      ]);

      $officeStart = trim((string) ($validated['office_start'] ?? '09:00'));
      if (! preg_match('/^([01]?\d|2[0-3]):[0-5]\d$/', $officeStart)) {
        return response()->json([
          'message' => 'office_start must be in H:mm or HH:mm format (e.g. 9:00 or 09:00).',
        ], 422);
      }

      $toleranceMinutes = (int) ($validated['tolerance_minutes'] ?? 15);
      $sectorId = isset($validated['sector_id']) ? (int) $validated['sector_id'] : null;

      $filterIds = null;
      if ($request->filled('employee_ids')) {
        $raw = $request->input('employee_ids');
        if (is_array($raw)) {
          $filterIds = array_values(array_unique(array_filter(array_map('intval', $raw))));
        } elseif (is_string($raw) && $raw !== '') {
          $filterIds = array_values(array_unique(array_filter(array_map('intval', explode(',', $raw)))));
        }
      }

      $accessibleQuery = EmployeeFacility::query()->select('employeeId')->distinct();
      $accessibleQuery = $this->applySectorFilter($accessibleQuery);
      if ($sectorId !== null) {
        $accessibleQuery->where('sectorId', $sectorId);
      }
      $accessibleQuery->whereRaw('LOWER(status) = ?', ['approved']);

      if ($filterIds !== null && count($filterIds) > 0) {
        $accessibleQuery->whereIn('employeeId', $filterIds);
      }

      $accessibleIds = $accessibleQuery->pluck('employeeId')->unique()->values()->all();

      sort($accessibleIds, SORT_NUMERIC);

      $total = count($accessibleIds);
      $perPage = (int) ($validated['per_page'] ?? 100);
      if ($perPage < 1) {
        $perPage = 100;
      }
      if ($perPage > TeamAttendanceDetailsService::MAX_EMPLOYEES) {
        $perPage = TeamAttendanceDetailsService::MAX_EMPLOYEES;
      }

      $lastPage = $total === 0 ? 1 : (int) max(1, (int) ceil($total / $perPage));
      $page = (int) ($validated['page'] ?? 1);
      if ($page < 1) {
        $page = 1;
      }
      if ($total > 0) {
        $page = min($page, $lastPage);
      } else {
        $page = 1;
      }

      $offset = ($page - 1) * $perPage;
      $pageIds = array_slice($accessibleIds, $offset, $perPage);

      $svc = app(TeamAttendanceDetailsService::class);
      $built = $svc->build(
        $pageIds,
        $validated['start_date'],
        $validated['end_date'],
        $sectorId,
        $officeStart,
        $toleranceMinutes
      );

      $payload = [
        'employees' => $built['employees'],
        'meta' => [
          'total' => $total,
          'page' => $page,
          'per_page' => $perPage,
          'last_page' => $lastPage,
        ],
      ];

      return response()->json([
        'message' => 'Success!',
        'data' => $payload,
      ], 200);
    } catch (\Illuminate\Validation\ValidationException $e) {
      return response()->json([
        'message' => 'Validation failed!',
        'errors' => $e->errors(),
      ], 422);
    } catch (\InvalidArgumentException $e) {
      return \App\Support\ApiError::from($e, 'VALIDATION_FAILED', 'The submitted data is invalid.', 422);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred!', 500);
    }
  }

// .......................................................................................
  public function individualUpdate(Request $request) {
    try {
      $payload = $request->payload;
      $employeeId = $request->employeeId;

      $svc = new \App\Services\Attendance\AttendanceSingleUpdateService();
      $data = $svc->updateAttendance($payload, $employeeId);

      return response()->json([
        'message' => 'Success!'
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error!', 500);
    }
  }


  /**
   * Get attendance summary.
   *
   * @param Request $request
   * @return \Illuminate\Http\JsonResponse
   */
  public function getAttendanceSummary(Request $request)
  {
      // Validate the incoming request
      $validatedData = $request->validate([
          'start_date' => 'required|date',
          'end_date' => 'required|date',
          'employee_id' => 'nullable|integer|exists:employees,id'
      ]);

      // Extract validated data
      $startDate = $validatedData['start_date'];
      $endDate = $validatedData['end_date'];
      $employeeId = $validatedData['employee_id'] ?? null;

      // Get the attendance summary from the service
      $attendanceService = app(\App\Services\AttendanceService::class);
      $summary = $attendanceService->getAttendanceSummary($startDate, $endDate, $employeeId);

      // Return the result as JSON
      return response()->json([
          'success' => true,
          'data' => $summary
      ]);
  }
// ////////////////////////////////////////////////////

public function getAllAttendanceSummary(Request $request)
    {
        $validated = $request->validate([
            'start_date'      => 'required|date',
            'end_date'        => 'required|date|after_or_equal:start_date',

            'page'            => 'nullable|integer|min:1',
            'limit'           => 'nullable|integer|min:1|max:200',
            'search'          => 'nullable|string|max:120',

            // ✅ employee filter (running/current facility)
            'sector_id'       => 'nullable|integer',
            'department_id'   => 'nullable|integer',
            'designation_id'  => 'nullable|integer',
            'facility_type'   => 'nullable|string|max:60',

            // ✅ details
            'include_records' => 'nullable|boolean',

            // ✅ weekend config ISO (1=Mon..7=Sun). BD: Fri+Sat = 5,6
            'weekend_days'    => 'nullable|string|max:20',

            // ✅ leave spent calc: unpaid count করবেন কিনা
            'count_unpaid_in_spent' => 'nullable|boolean',

            // ✅ attendance count scope
            // all = all sectors (default)
            // only_searched_sector = শুধু sector_id এর attendance
            'attendance_scope' => 'nullable|in:all,only_searched_sector',
            // absent deduction
            'absent_deduction' => 'nullable|integer|min:0|max:365',
        ]);

        $svc = app(AttendanceService::class);

        $result = $svc->getTotalAttendanceSummary(
            $validated['start_date'],
            $validated['end_date'],
            [
                'page' => (int)($validated['page'] ?? 1),
                'limit' => (int)($validated['limit'] ?? 100),
                'search' => $validated['search'] ?? null,

                'sector_id' => $validated['sector_id'] ?? null,
                'department_id' => $validated['department_id'] ?? null,
                'designation_id' => $validated['designation_id'] ?? null,
                'facility_type' => $validated['facility_type'] ?? null,

                'include_records' => (bool)($validated['include_records'] ?? false),

                'weekend_days' => $validated['weekend_days'] ?? '5,6',
                'count_unpaid_in_spent' => (bool)($validated['count_unpaid_in_spent'] ?? false),

                'attendance_scope' => $validated['attendance_scope'] ?? 'all',
                // absent deduction
                'absent_deduction' => (int)($validated['absent_deduction'] ?? 0),
            ]
        );

        return response()->json([
            'success' => true,
            'meta'    => $result['meta'],
            'data'    => $result['data'],
        ]);
    }


public function getLeaveBalance(Request $request)
{
    $validated = $request->validate([
        'start_date'    => 'required|date',
        'end_date'      => 'required|date|after_or_equal:start_date',
        'page'          => 'nullable|integer|min:1',
        'limit'         => 'nullable|integer|min:1|max:200',
        'search'        => 'nullable|string|max:120',
        'sector_id'     => 'nullable|integer',
        'department_id' => 'nullable|integer',
        'designation_id'=> 'nullable|integer',
        'facility_type' => 'nullable|string|max:60',
    ]);

    $svc = app(\App\Services\LeaveBalanceService::class);

    // knowing($validated); // remove if exists

    $result = $svc->getLeaveBalances(
        $validated['start_date'],
        $validated['end_date'],
        [
            'page' => (int)($validated['page'] ?? 1),
            'limit' => (int)($validated['limit'] ?? 50),
            'search' => $validated['search'] ?? null,
            'sector_id' => $validated['sector_id'] ?? null,
            'department_id' => $validated['department_id'] ?? null,
            'designation_id' => $validated['designation_id'] ?? null,
            'facility_type' => $validated['facility_type'] ?? null,
        ]
    );

    return response()->json([
        'success' => true,
        'meta' => $result['meta'],
        'data' => $result['data'],
    ]);
}


}
