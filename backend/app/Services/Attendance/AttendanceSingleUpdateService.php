<?php

namespace App\Services\Attendance;

use App\Models\Attendance;
use App\Models\Employee;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\Holiday; // holidays table
use App\Models\Leave;   // leaves table

use App\Models\NewAttendanceInfo;
use App\Models\NewAttendanceDetail;
use Illuminate\Support\Facades\Schema;
use App\Models\NewLeaveStock;
use App\Models\NewLeaveLedger;
use App\Models\NewLeaveYear;
use App\Models\NewLeaveType;
class AttendanceSingleUpdateService
{
  // payload[] { attendanceId, attendanceType }

//   ..........................................................................
public function updateAttendanceold($payload, $employeeId)
  {
      // Get employee information
      $employee = Employee::find($employeeId);


      $empName = $employee->first_name . " " . $employee->last_name;
      $empId = (string) $employee->emp_id;

      // Iterate over the payload
      foreach ($payload as $item) {
          $attendanceId = $item['attendanceId'];
          $attendanceType =$item['attendanceType'];

          // Get the attendance record with attendanceId
          $attendanceRecord = Attendance::find($attendanceId);

          if (!$attendanceRecord) {
              Log::error("Attendance record not found.", ['attendanceId' => $attendanceId]);
              continue;
          }

          // Decode the attendance JSON data
          $attDataJSON = json_decode($attendanceRecord->attendance, true);
          $didUpdate = false;
          foreach ($attDataJSON as $index => $attInfo) {
              if ((string) $attInfo['employeeId'] === (string) $employeeId) {
                  // Update existing record
                  $attDataJSON[$index] = [
                    //   'empId' => $empId,
                    //   'employeeId' => (string) $employeeId,
                    //   'empName' => $empName,
                    //   'inTime' => $attInfo['inTime'] ?? null,
                    //   'outTime' => $attInfo['outTime'] ?? null,
                    //   'overTime' => $attInfo['overTime'] ?? null,
                    //   'attendanceType' => $attendanceType,
                    //   'leaveTypeId' => $attInfo['leaveTypeId'] ?? null,
                    //   'meditation' => 'Absent'
                    'employeeId' => (string) $employeeId,
                    'empName' => $empName,
                    'empId' => $empId,
                    'attendanceType' => $attendanceType,
                    'leaveTypeId' => null,
                    'inTime' => null,
                    'outTime' => null,
                    'overTime' => null,
                    'meditation' => 'false'
                  ];
                  $didUpdate = true;
                  break;
              }
          }

          // If no matching entry was found, add a new one with the required format
          if (!$didUpdate) {
              $attDataJSON[] = [
                'employeeId' => (string) $employeeId,
                'empName' => $empName,
                'empId' => $empId,
                'attendanceType' => $attendanceType,
                'leaveTypeId' => null,
                'inTime' => null,
                'outTime' => null,
                'overTime' => null,
                'meditation' => 'false'
              ];
          }

          // Save the updated JSON data back to the attendance record
          $attendanceRecord->attendance = json_encode($attDataJSON);
          $attendanceRecord->save();
      }
  }
  public function updateAttendance(array $payload, int $employeeId)
//   public function updateAttendance(array $payload = [], int $employeeId)
{
    $employee = Employee::find($employeeId);
    if (!$employee) return;

    $empName  = trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''));
    $empIdStr = (string) ($employee->emp_id ?? '');

    $facility = DB::table('employee_facilities')
        ->where('employeeId', $employeeId)
        ->whereNull('deleted_at')
        ->orderByDesc('id')
        ->first();

    $sectorId     = (int)($facility->sectorId ?? 0);
    $shiftId      = (int)($facility->shiftId ?? 0);
    $departmentId = (int)($facility->departmentId ?? 0);

    DB::transaction(function () use (
        $payload, $employeeId, $empName, $empIdStr, $sectorId, $shiftId, $departmentId
    ) {
        foreach ($payload as $item) {

            $attendanceId   = (int)($item['attendanceId'] ?? 0);
            $attendanceTypeRaw = $item['attendanceType'] ?? null;

            if ($attendanceId <= 0) continue;

            // ✅ normalize attendanceType: allow NULL / empty
            $attendanceType = is_string($attendanceTypeRaw) ? trim($attendanceTypeRaw) : null;
            if ($attendanceType === '' || $attendanceType === 'null' || $attendanceType === 'NULL') {
                $attendanceType = null;
            }

            $attendanceRecord = Attendance::find($attendanceId);
            if (!$attendanceRecord) continue;

            $attDate = $this->resolveOldAttendanceDate($attendanceRecord);
            if (!$attDate) continue;

            // $t = strtolower(trim((string)$attendanceType));
            $t = is_string($attendanceType) ? strtolower(trim($attendanceType)) : null;

            // ✅ Rule: Present/Absent/NULL always allowed
            // ✅ But Leave/Holiday only if approved exists
            if ($attendanceType !== null) {
                if (in_array($t, ['leave', 'l'], true)) {
                    if (!$this->isLeaveApproved($employeeId, $attDate)) {
                        // leave approved না -> Leave দিতে পারবে না
                        continue;
                    }
                }
                if (in_array($t, ['holiday', 'h'], true)) {
                    if (!$this->isHolidayApproved($attDate, $departmentId)) {
                        continue;
                    }
                }

            }
            $isHolidayApproved = $this->isHolidayApproved($attDate, $departmentId);

            $condForCompOff = $isHolidayApproved && ( $sectorId === 1 || $departmentId !== 6 );

            if ($condForCompOff) {
                $this->creditCompOffOnce($employeeId, $attDate, $attendanceId);
            }

            // =====================================================
            // 1) ✅ OLD attendances JSON update
            // =====================================================
            $attDataJSON = json_decode($attendanceRecord->attendance, true);
            if (!is_array($attDataJSON)) $attDataJSON = [];

            $didUpdate = false;
            foreach ($attDataJSON as $index => $attInfo) {
                if ((string)($attInfo['employeeId'] ?? '') === (string)$employeeId) {
                    $attDataJSON[$index] = [
                        'employeeId' => (string)$employeeId,
                        'empName' => $empName,
                        'empId' => $empIdStr,
                        'attendanceType' => $attendanceType,   // ✅ can be null
                        'leaveTypeId' => null,
                        'inTime' => $attInfo['inTime'] ?? null,
                        'outTime' => $attInfo['outTime'] ?? null,
                        'overTime' => $attInfo['overTime'] ?? null,
                        'meditation' => $attInfo['meditation'] ?? 'false',
                    ];
                    $didUpdate = true;
                    break;
                }
            }

            if (!$didUpdate) {
                $attDataJSON[] = [
                    'employeeId' => (string)$employeeId,
                    'empName' => $empName,
                    'empId' => $empIdStr,
                    'attendanceType' => $attendanceType,     // ✅ can be null
                    'leaveTypeId' => null,
                    'inTime' => null,
                    'outTime' => null,
                    'overTime' => null,
                    'meditation' => 'false',
                ];
            }

            $attendanceRecord->attendance = json_encode($attDataJSON);
            $attendanceRecord->save();

            // =====================================================
            // 2) ✅ NEW attendance tables update (ONLY if exists)
            // =====================================================
            $this->syncNewAttendanceTablesIfExists(
                $attendanceId,
                $attDate,
                $employeeId,
                $attendanceType, // ✅ can be null
                $sectorId,
                $shiftId
            );
        }
    });
}

private function resolveOldAttendanceDate($attendanceRecord): ?string
{
    $raw = $attendanceRecord->attendanceDate
        ?? $attendanceRecord->attDate
        ?? $attendanceRecord->date
        ?? $attendanceRecord->dDate
        ?? null;

    if (!$raw) return null;
    return Carbon::parse($raw)->toDateString();
}

// ✅ holidays table: startDate/endDate/status + depHoliday
private function isHolidayApproved(string $date, int $employeeDepartmentId = 0): bool
{
    // 1) Approved + date range match holiday খুঁজবে
    $q = Holiday::query()
        ->where('status', 'approved')
        ->whereNull('deleted_at')
        ->whereDate('startDate', '<=', $date)
        ->whereDate('endDate', '>=', $date);

    // 2) SPECIAL RULE:
    // depHoliday = 6 হলে -> শুধু dept 6 employee allowed
    // depHoliday != 6 হলে -> সবাই allowed (no dept filter)

    $q->where(function ($w) use ($employeeDepartmentId) {

        // ✅ all employees: holidays where depHoliday is NOT 6 (including NULL/0/other depts)
        $w->whereNull('depHoliday')
          ->orWhere('depHoliday', 0)
          ->orWhere('depHoliday', '!=', 6);

        // ✅ only dept 6 employees: holidays where depHoliday = 6 AND employee dept = 6
        if ((int)$employeeDepartmentId === 6) {
            $w->orWhere('depHoliday', 6);
        }
    });

    return $q->exists();
}


// ✅ leaves table: employeeId/startDate/endDate/status
private function isLeaveApproved(int $employeeId, string $date): bool
{
    return Leave::query()
        ->where('employeeId', $employeeId)
        ->where('status', 'approved')   // ✅ declined/pending ignore
        ->whereNull('deleted_at')
        ->whereDate('startDate', '<=', $date)
        ->whereDate('endDate', '>=', $date)
        ->exists();
}
private function syncNewAttendanceTablesIfExists(
    int $oldAttendanceId,
    string $attDate,
    int $employeeId,
    ?string $attendanceType,
    int $sectorId,
    int $shiftId
): void {

    // ✅ table exists check (optional but safe)
    if (!Schema::hasTable((new NewAttendanceInfo)->getTable())
        || !Schema::hasTable((new NewAttendanceDetail)->getTable())) {
        return;
    }

    // =========================
    // 1) ✅ Header (NewAttendanceInfo) find or create
    // =========================
    $info = NewAttendanceInfo::query()
        ->whereNull('deleted_at')
        ->where('oldAttendanceId', $oldAttendanceId)
        ->first();

    if (!$info) {
        // ✅ create header if missing
        $create = ['oldAttendanceId' => $oldAttendanceId];

        // only set columns if they exist in your table
        $infoTable = (new NewAttendanceInfo)->getTable();
        if (Schema::hasColumn($infoTable, 'attDate'))  $create['attDate']  = $attDate;
        if (Schema::hasColumn($infoTable, 'sectorId')) $create['sectorId'] = $sectorId;
        if (Schema::hasColumn($infoTable, 'shiftId'))  $create['shiftId']  = $shiftId;

        $info = NewAttendanceInfo::create($create);
    }

    // =========================
    // 2) ✅ Detail (NewAttendanceDetail) updateOrCreate
    // =========================
    $detailTable = (new NewAttendanceDetail)->getTable();

    $where = [
        'newAttendanceId' => $info->id,
        'employeeId'      => $employeeId,
    ];
    if (Schema::hasColumn($detailTable, 'attDate')) {
        $where['attDate'] = $attDate;
    }

    $update = [];
    if (Schema::hasColumn($detailTable, 'sectorId'))       $update['sectorId'] = $sectorId;
    if (Schema::hasColumn($detailTable, 'shiftId'))        $update['shiftId']  = $shiftId;
    if (Schema::hasColumn($detailTable, 'attendanceType')) $update['attendanceType'] = $attendanceType; // ✅ can be null
    if (Schema::hasColumn($detailTable, 'newLeaveTypeId')) $update['newLeaveTypeId'] = null;

    if (Schema::hasColumn($detailTable, 'refTable')) $update['refTable'] = 'attendances';
    if (Schema::hasColumn($detailTable, 'refId'))    $update['refId']    = $oldAttendanceId;

    NewAttendanceDetail::updateOrCreate($where, $update);

    // ✅ header totals recalc
    $this->recalcNewAttendanceInfoTotals($info->id);
}


private function syncNewAttendanceTablesIfExistsOLD(
    int $oldAttendanceId,
    string $attDate,
    int $employeeId,
    ?string $attendanceType,
    int $sectorId,
    int $shiftId
): void {
    $info = NewAttendanceInfo::query()
        ->whereNull('deleted_at')
        ->where('oldAttendanceId', $oldAttendanceId)
        ->first();

    if (!$info) return;

    // ✅ detail find should be under this header (newAttendanceId)
    $detail = NewAttendanceDetail::query()
        ->whereNull('deleted_at')
        ->where('newAttendanceId', $info->id)
        ->where('employeeId', $employeeId)
        ->whereDate('attDate', $attDate)
        ->first();

    if (!$detail) return; // (চাইলে updateOrCreate করতে পারেন)

    $detail->sectorId        = $sectorId;
    $detail->attDate         = $attDate;
    $detail->attendanceType  = $attendanceType; // ✅ can be null
    $detail->newLeaveTypeId  = null;

    $detail->refTable = 'attendances';
    $detail->refId    = $oldAttendanceId;

    $detail->save();

    // ✅ header total/count আপডেট
    $this->recalcNewAttendanceInfoTotals($info->id);
}
private function recalcNewAttendanceInfoTotals(int $newAttendanceId): void
{
    $info = NewAttendanceInfo::query()->find($newAttendanceId);
    if (!$info) return;

    $q = NewAttendanceDetail::query()
        ->whereNull('deleted_at')
        ->where('newAttendanceId', $newAttendanceId);

    $total   = (clone $q)->count();

    // ✅ attendanceType normalize counts (lowercase match)
    $present = (clone $q)->whereIn(DB::raw('LOWER(attendanceType)'), ['present', 'p'])->count();
    $absent  = (clone $q)->whereIn(DB::raw('LOWER(attendanceType)'), ['absent', 'a'])->count();
    $leave   = (clone $q)->whereIn(DB::raw('LOWER(attendanceType)'), ['leave', 'l'])->count();
    $holiday = (clone $q)->whereIn(DB::raw('LOWER(attendanceType)'), ['holiday', 'h'])->count();


    $table = $info->getTable();
    $update = [];

    // ✅ টেবিলে যে column আছে শুধু সেগুলো update হবে
    if (Schema::hasColumn($table, 'total'))        $update['total'] = $total;
    if (Schema::hasColumn($table, 'totalEmployee'))$update['totalEmployee'] = $total;

    if (Schema::hasColumn($table, 'present'))      $update['present'] = $present;
    if (Schema::hasColumn($table, 'absent'))       $update['absent'] = $absent;
    if (Schema::hasColumn($table, 'leave'))        $update['leave'] = $leave;
    if (Schema::hasColumn($table, 'holiday'))      $update['holiday'] = $holiday;

    if (!empty($update)) {
        $info->fill($update)->save();
    }
}

private function creditCompOffOnce(int $employeeId, string $date, int $refAttendanceId): void
{
    // ✅ Resolve Leave Year (date range)
    $year = \App\Models\NewLeaveYear::query()
        ->whereNull('deleted_at')
        ->whereDate('startDate', '<=', $date)
        ->whereDate('endDate', '>=', $date)
        ->first();

    if (!$year) return;

    // ✅ Resolve CompOff Leave Type
    $type = \App\Models\LeaveType::query()
        ->whereNull('deleted_at')
        ->where(function ($q) {
            $q->where('id', '4')
              ->orWhere('lname', 'CompOff')
            ;
        })
        ->first();

    if (!$type) return;

    // ✅ Prevent double credit (same date + ref)
    $already = \App\Models\NewLeaveLedger::query()
        ->where('employeeId', $employeeId)
        ->where('newLeaveYearId', $year->id)
        ->where('newLeaveTypeId', $type->id)
        ->whereDate('trxDate', $date)
        ->where('trxType', 'compoff_earn')
        ->where('refId', $refAttendanceId)
        ->exists();

    if ($already) return;

    // ✅ Stock row lock
    $stock = \App\Models\NewLeaveStock::query()
        ->where('employeeId', $employeeId)
        ->where('newLeaveYearId', $year->id)
        ->where('newLeaveTypeId', $type->id)
        ->lockForUpdate()
        ->first();

    if (!$stock) {
        $stock = \App\Models\NewLeaveStock::create([
            'employeeId' => $employeeId,
            'newLeaveYearId' => $year->id,
            'newLeaveTypeId' => $type->id,
            'earned' => 0,
            'used' => 0,
            'adjusted' => 0,
            'balance' => 0,
            'lastUpdated' => $date,
        ]);
        $stock->refresh();
    }

    // ✅ Credit +1
    $stock->earned  = (float)$stock->earned + 1;
    $stock->balance = (float)$stock->balance + 1;
    $stock->lastUpdated = $date;
    $stock->save();

    // ✅ Ledger insert
    \App\Models\NewLeaveLedger::create([
        'employeeId' => $employeeId,
        'newLeaveYearId' => $year->id,
        'newLeaveTypeId' => $type->id,
        'trxDate' => $date,
        // 'trxType' => 'COMOFF',
        'trxType' => 'compoff_earn',
        'days' => 1,
        'refTable' => 'HOLIDAY_COMOFF',
        'refId' => $refAttendanceId,
        'note' => 'CompOff +1 for approved holiday',
        'balanceAfter' => (float)$stock->balance,
    ]);
}

}
