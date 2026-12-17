<?php

namespace App\Services\Attendance;

use App\Models\Attendance; // OLD
use App\Models\NewAttendanceInfo;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AttendanceDualWriteService
{
  /**
   * OLD create + NEW create (pending)
   */
  public function createBoth(array $data, int $userId): Attendance
  {
    return DB::transaction(function () use ($data, $userId) {

      // ✅ normalize attendance items before saving
      $data['attendance'] = $this->normalizeAttendanceItems(
        $data['attendance'] ?? [],
        $data['date']
      );

      // 1) create OLD
      $old = new Attendance();
      $old->sectorId     = $data['sectorId'];
      $old->shiftId      = $data['shiftId'] ?? null;
      $old->holidayCount = $data['holidayCount'] ?? 0;
      $old->presentCount = $data['presentCount'] ?? 0;
      $old->absentCount  = $data['absentCount'] ?? 0;
      $old->leaveCount   = $data['leaveCount'] ?? 0;
      $old->date         = $data['date'];
      $old->status       = 'pending';
      $old->attendance   = json_encode($data['attendance'] ?? [], JSON_UNESCAPED_UNICODE);
      $old->crBy         = $userId;
      $old->save();

      // 2) sync to NEW (pending)
      $this->syncOldToNew($old);

      return $old;
    });
  }

  /**
   * OLD update + NEW update (pending)
   */
  public function updateBoth(Attendance $old, array $data): Attendance
  {
    return DB::transaction(function () use ($old, $data) {

      // ✅ normalize attendance items before saving
      $data['attendance'] = $this->normalizeAttendanceItems(
        $data['attendance'] ?? [],
        $data['date']
      );

      $old->sectorId     = $data['sectorId'];
      $old->shiftId      = $data['shiftId'] ?? null;
      $old->holidayCount = $data['holidayCount'] ?? 0;
      $old->presentCount = $data['presentCount'] ?? 0;
      $old->absentCount  = $data['absentCount'] ?? 0;
      $old->leaveCount   = $data['leaveCount'] ?? 0;
      $old->date         = $data['date'];

      // update করলে আবার pending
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
        'attDate'       => $old->date,

        'presentCount'  => (int)($old->presentCount ?? 0),
        'absentCount'   => (int)($old->absentCount ?? 0),
        'leaveCount'    => (int)($old->leaveCount ?? 0),
        'holidayCount'  => (int)($old->holidayCount ?? 0),

        'source'        => 'api',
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
      $employeeId = (int)($it['employeeId'] ?? 0);
      if (!$employeeId) continue;

      // ✅ keep original like "Present/Absent/Leave/Holiday" (or null)
      $type = $it['attendanceType'] ?? null;
      if (is_string($type)) $type = trim($type);
      if ($type === '' || $type === 'null' || $type === 'NULL') $type = null;

      // old leaveTypeId -> newLeaveTypeId
      $leaveTypeId = $it['leaveTypeId'] ?? null;
      $leaveTypeId = ($leaveTypeId === '' ? null : $leaveTypeId);

      $rows[] = [
        'newAttendanceId' => $info->id,
        'sectorId'  => (int)$old->sectorId,
        'employeeId'=> $employeeId,
        'attDate' => $old->date,

        'newLeaveTypeId' => $leaveTypeId ? (int)$leaveTypeId : null,
        'attendanceType' => $type,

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

        'status' => ($status === 'approved') ? 'approved' : 'pending',

        'created_at' => $now,
        'updated_at' => $now,
      ];
    }

    foreach (array_chunk($rows, 1000) as $chunk) {
      DB::table('new_attendance_details')->insert($chunk);
    }

    return $info;
  }

  /**
   * ✅ Leave/Holiday approved gating (store/update time)
   * - Present/Absent/NULL always allowed
   * - Leave only if leave approved for that employee+date
   * - Holiday only if holiday approved for that employee+date (dept-6 special rule)
   */
  private function normalizeAttendanceItems(array $items, string $date): array
  {
    $date = Carbon::parse($date)->toDateString();

    foreach ($items as &$it) {
      $empId = (int)($it['employeeId'] ?? 0);
      if (!$empId) continue;

      $raw = $it['attendanceType'] ?? null;
      $type = is_string($raw) ? trim($raw) : null;
      if ($type === '' || $type === 'null' || $type === 'NULL') $type = null;

      $t = strtolower((string)$type);

      // latest departmentId (for holiday rule)
      $fac = DB::table('employee_facilities')
        ->where('employeeId', $empId)
        ->whereNull('deleted_at')
        ->orderByDesc('id')
        ->first();

      $deptId = (int)($fac->departmentId ?? 0);

      $leaveApproved = DB::table('leaves')
        ->whereNull('deleted_at')
        ->where('employeeId', $empId)
        ->where('status', 'approved')
        ->whereDate('startDate', '<=', $date)
        ->whereDate('endDate', '>=', $date)
        ->exists();

      $holidayApproved = DB::table('holidays')
        ->whereNull('deleted_at')
        ->where('status', 'approved')
        ->whereDate('startDate', '<=', $date)
        ->whereDate('endDate', '>=', $date)
        ->where(function ($q) use ($deptId) {
          // depHoliday=6 => only dept 6
          $q->whereNull('depHoliday')
            ->orWhere('depHoliday', 0)
            ->orWhere('depHoliday', '!=', 6);

          if ($deptId === 6) {
            $q->orWhere('depHoliday', 6);
          }
        })
        ->exists();

      // ✅ Gate only Leave/Holiday
      if ($type !== null) {
        if (in_array($t, ['leave', 'l'], true) && !$leaveApproved) $type = null;
        if (in_array($t, ['holiday', 'h'], true) && !$holidayApproved) $type = null;
      }

      $it['attendanceType'] = $type; // can be null
    }
    unset($it);

    return $items;
  }
}
