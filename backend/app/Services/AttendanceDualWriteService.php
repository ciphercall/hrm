<?php
namespace App\Services;

use App\Models\Attendance; // OLD model
use App\Models\NewAttendanceInfo;
use Illuminate\Support\Facades\DB;

class AttendanceDualWriteService
{
  /**
   * OLD create + NEW create (pending)
   */
  public function createBoth(array $data, int $userId): Attendance
  {
    return DB::transaction(function () use ($data, $userId) {

      // 1) create OLD
      $old = new Attendance();
      $old->sectorId     = $data['sectorId'];
      $old->shiftId      = $data['shiftId'] ?? null;
      $old->holidayCount = $data['holidayCount'] ?? 0;
      $old->presentCount = $data['presentCount'] ?? 0;
      $old->absentCount  = $data['absentCount'] ?? 0;
      $old->leaveCount   = $data['leaveCount'] ?? 0;
      $old->date         = $data['date']; // OLD schema
      $old->status       = 'pending';
      $data['attendance'] = $this->normalizeAttendanceItems(
        $data['attendance'] ?? [],
        $data['date'],
        (int)($data['sectorId'] ?? 0),
        (int)($data['shiftId'] ?? 0)
    );

      $old->attendance   = json_encode($data['attendance'] ?? [], JSON_UNESCAPED_UNICODE);
      $old->crBy         = $userId;
      $old->save();

      // 2) sync to NEW (pending)
      $this->syncOldToNew($old);

      return $old;
    });
  }
  private function normalizeAttendanceItems(array $items, string $date, int $sectorId, int $shiftId): array
  {
      $date = \Carbon\Carbon::parse($date)->toDateString();

      foreach ($items as &$it) {

          $empId = (int)($it['employeeId'] ?? 0);
          if (!$empId) continue;

          // attendanceType normalize (allow null)
          $raw = $it['attendanceType'] ?? null;
          $type = is_string($raw) ? trim($raw) : null;
          if ($type === '' || $type === 'null' || $type === 'NULL') $type = null;

          $t = strtolower((string)$type);

          // employee department
          $fac = DB::table('employee_facilities')
              ->where('employeeId', $empId)
              ->whereNull('deleted_at')
              ->orderByDesc('id')
              ->first();

          $deptId = (int)($fac->departmentId ?? 0);

          // approved checks
          $leaveApproved   = $this->isLeaveApproved($empId, $date);
          $holidayApproved = $this->isHolidayApprovedByRule($date, $deptId);

          // ✅ Rule:
          // Present/Absent/NULL always ok
          // Leave only if approved, Holiday only if approved
          if ($type !== null) {
              if (in_array($t, ['leave','l'], true) && !$leaveApproved) {
                  $type = null;
              }
              if (in_array($t, ['holiday','h'], true) && !$holidayApproved) {
                  $type = null;
              }
          }

          // ✅ Auto fill when NULL:
          // leave approved => Leave
          // else holiday approved => Holiday
          if ($type === null) {
              if ($leaveApproved) $type = 'Leave';
              else if ($holidayApproved) $type = 'Holiday';
          }

          // keep original case format
          $it['attendanceType'] = $type; // can be null
      }
      unset($it);

      return $items;
  }

  private function isLeaveApproved(int $employeeId, string $date): bool
  {
      return \App\Models\Leave::query()
          ->where('employeeId', $employeeId)
          ->where('status', 'approved')
          ->whereNull('deleted_at')
          ->whereDate('startDate', '<=', $date)
          ->whereDate('endDate', '>=', $date)
          ->exists();
  }

  /**
   * Your rule:
   * - depHoliday=6 => only dept 6
   * - depHoliday != 6 (or null/0/other) => all departments
   */
  private function isHolidayApprovedByRule(string $date, int $employeeDeptId): bool
  {
      return \App\Models\Holiday::query()
          ->where('status', 'approved')
          ->whereNull('deleted_at')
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
   * OLD update + NEW update (pending)
   */
  public function updateBoth(Attendance $old, array $data): Attendance
  {
    return DB::transaction(function () use ($old, $data) {

      $old->sectorId     = $data['sectorId'];
      $old->shiftId      = $data['shiftId'] ?? null;
      $old->holidayCount = $data['holidayCount'] ?? 0;
      $old->presentCount = $data['presentCount'] ?? 0;
      $old->absentCount  = $data['absentCount'] ?? 0;
      $old->leaveCount   = $data['leaveCount'] ?? 0;
      $old->date         = $data['date'];

      // আপনার system অনুযায়ী update করলে আবার pending
      $old->status       = 'pending';
      $old->attendance   = json_encode($data['attendance'] ?? [], JSON_UNESCAPED_UNICODE);
      $old->save();

      $this->syncOldToNew($old);

      return $old;
    });
  }

  /**
   * OLD + NEW status update (transactional)
   * Side-effects only once on transition to approved
   */
  public function updateStatusBoth(
    Attendance $old,
    string $newStatus,
    int $appBy,
    ?callable $sideEffectsOnApprovedTransition = null
  ): Attendance {
    return DB::transaction(function () use ($old, $newStatus, $appBy, $sideEffectsOnApprovedTransition) {

      $prev = strtolower((string)$old->status);
      $ns   = strtolower((string)$newStatus);

      $isBecomingApproved = ($ns === 'approved' && $prev !== 'approved');

      // ✅ run business side effects ONCE
      if ($isBecomingApproved && $sideEffectsOnApprovedTransition) {
        $sideEffectsOnApprovedTransition($old);
      }

      // OLD update
      $old->status = $newStatus;
      $old->appBy  = $appBy;
      $old->save();

      // NEW sync (status + approved_at reflect)
      $approvedAt = ($ns === 'approved') ? now() : null;
      $this->syncOldToNew($old, $approvedAt);

      return $old;
    });
  }

  /**
   * Core: OLD row -> NEW info + details (your schema)
   */
  public function syncOldToNew(Attendance $old, $approvedAt = null): NewAttendanceInfo
  {
    $status = strtolower((string)($old->status ?? 'pending'));

    // ✅ NEW header upsert by oldAttendanceId
    $info = NewAttendanceInfo::updateOrCreate(
      ['oldAttendanceId' => $old->id],
      [
        'companyId'     => (int)($old->companyId ?? 3),
        'sectorId'      => (int)$old->sectorId,
        'shiftId'       => $old->shiftId ? (int)$old->shiftId : null,

        // your new table date column
        'attDate'       => $old->date,

        'presentCount'  => (int)($old->presentCount ?? 0),
        'absentCount'   => (int)($old->absentCount ?? 0),
        'leaveCount'    => (int)($old->leaveCount ?? 0),
        'holidayCount'  => (int)($old->holidayCount ?? 0),

        'source'        => 'api', // since coming from your API
        'crBy'          => $old->crBy ?? null,
        'appBy'         => $old->appBy ?? null,
        'status'        => $status,
        'approved_at'   => ($status === 'approved') ? ($approvedAt ?? now()) : null,
      ]
    );

    // ✅ Replace details (safe for re-run)
    DB::table('new_attendance_details')
      ->where('newAttendanceId', $info->id)
      ->delete();

    // decode OLD JSON
    $items = $old->attendance;
    if (is_string($items)) $items = json_decode($items, true);

    $now = now();
    $rows = [];

    foreach (($items ?? []) as $it) {
      $employeeId = (int)($it['employeeId'] ?? $it->employeeId ?? 0);
      if (!$employeeId) continue;

      $type = strtolower((string)($it['attendanceType'] ?? $it->attendanceType ?? ''));

      // old leaveTypeId -> newLeaveTypeId
      $leaveTypeId = $it['leaveTypeId'] ?? $it->leaveTypeId ?? null;
      $leaveTypeId = ($leaveTypeId === '' ? null : $leaveTypeId);

      $rows[] = [
        'newAttendanceId' => $info->id,

        // 'companyId' => (int)($old->companyId ?? 3),
        'sectorId'  => (int)$old->sectorId,
        // 'shiftId'   => $old->shiftId ? (int)$old->shiftId : null,
        'employeeId'=> $employeeId,

        'attDate' => $old->date,

        'newLeaveTypeId' => $leaveTypeId ? (int)$leaveTypeId : null,
        'attendanceType' => $type,

        // from old JSON you don’t have these → null/0
        'inTime' => null,
        'outTime'=> null,
        'workMinutes' => 0,
        'lateMinutes' => 0,
        'earlyLeaveMinutes' => 0,
        'overtimeMinutes' => 0,
        'holidayId' => null,

        'source' => 'api',
        'meditation' => null,
        'note' => null,

        'refTable' => 'attendances',
        'refId'    => $old->id,

        // detail status: header approved/pending অনুযায়ী রাখুন
        'status' => ($status === 'approved') ? 'approved' : 'pending',

        'created_at' => $now,
        'updated_at' => $now,
      ];
    }

    // bulk insert
    foreach (array_chunk($rows, 1000) as $chunk) {
      DB::table('new_attendance_details')->insert($chunk);
    }

    return $info;
  }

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

  // ✅ CompOff type id = 4 (আপনারটা)
  $typeId = 4;

  // ✅ Prevent duplicate
  $already = \App\Models\NewLeaveLedger::query()
    ->where('employeeId', $employeeId)
    ->where('newLeaveYearId', $year->id)
    ->where('newLeaveTypeId', $typeId)
    ->whereDate('trxDate', $date)
    ->where('trxType', 'CREDIT') // ✅ if your enum uses CR then change to 'CR'
    ->where('refTable', 'HOLIDAY_COMOFF')
    ->where('refId', $refAttendanceId)
    ->exists();

  if ($already) return;

  // ✅ Stock lock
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
    'trxType' => 'compoff_earn',               // ✅ CR হলে CR
    'days' => 1,
    'refTable' => 'HOLIDAY_COMOFF',
    'refId' => $refAttendanceId,
    'note' => 'CompOff +1 (Approved holiday + Present)',
  ]);
}

}
