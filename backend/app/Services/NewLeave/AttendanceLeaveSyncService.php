<?php

namespace App\Services\NewLeave;

use App\Models\Leave;
use App\Models\EmployeeFacility;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AttendanceLeaveSyncService
{
    public function applyLeaveToExistingAttendanceBoth(Leave $leave): void
    {
        $employeeId = (int)$leave->employeeId;
        if ($employeeId <= 0) return;

        // ✅ employee facility -> sector/shift (header match এর জন্য দরকার)
        $facility = EmployeeFacility::where('employeeId', $employeeId)->orderByDesc('id')->first();
        if (!$facility) return;

        $sectorId = (int)($facility->sectorId ?? 0);
        $shiftId  = (int)($facility->shiftId ?? 0);
        if ($sectorId <= 0 || $shiftId <= 0) return;

        $from = Carbon::parse($leave->startDate);
        $to   = Carbon::parse($leave->endDate);

        $leaveTypeId = (int)($leave->leaveTypeId ?? 0);

        for ($d = $from->copy(); $d->lte($to); $d->addDay()) {
            $attDate = $d->toDateString();

            // 1) OLD attendance update (if exists)
            $this->updateOldAttendanceIfExists($employeeId, $sectorId, $shiftId, $attDate, $leaveTypeId, (int)$leave->id);

            // 2) NEW attendance update (if exists)  ✅ details এ shiftId লাগবে না
            $this->updateNewAttendanceIfExists($employeeId, $sectorId, $shiftId, $attDate, $leaveTypeId, (int)$leave->id);
        }
    }

    private function updateOldAttendanceIfExists(
        int $employeeId, int $sectorId, int $shiftId, string $attDate, int $leaveTypeId, int $leaveId
    ): void {
        $att = DB::table('attendances')
            ->where('sectorId', $sectorId)
            ->where('shiftId', $shiftId)
            ->whereDate('date', $attDate)
            ->lockForUpdate()
            ->first();

        if (!$att) return;

        $items = is_string($att->attendance) ? json_decode($att->attendance, true) : (array)$att->attendance;
        if (!is_array($items) || empty($items)) return;

        $changed = false;

        foreach ($items as &$row) {
            $eid = (int)($row['employeeId'] ?? 0);
            if ($eid !== $employeeId) continue;

            $type = strtolower(trim((string)($row['attendanceType'] ?? '')));

            // ✅ only present/absent -> leave
            if ($type === 'present' || $type === 'absent') {
                $row['attendanceType'] = 'Leave';
                if ($leaveTypeId > 0) $row['leaveTypeId'] = $leaveTypeId;
                $row['meditation'] = $row['meditation'] ?? 'Leave Approved';
                $changed = true;
            }
            break;
        }
        unset($row);

        if (!$changed) return;

        // recalc counts
        $present=0; $absent=0; $leaveC=0; $holiday=0;
        foreach ($items as $r) {
            $t = strtolower(trim((string)($r['attendanceType'] ?? '')));
            if ($t === 'present') $present++;
            elseif ($t === 'absent') $absent++;
            elseif ($t === 'leave') $leaveC++;
            elseif ($t === 'holiday') $holiday++;
        }

        DB::table('attendances')->where('id', $att->id)->update([
            'attendance'   => json_encode($items, JSON_UNESCAPED_UNICODE),
            'presentCount' => $present,
            'absentCount'  => $absent,
            'leaveCount'   => $leaveC,
            'holidayCount' => $holiday,
            'updated_at'   => now(),
        ]);
    }

    private function updateNewAttendanceIfExists(
        int $employeeId, int $sectorId, int $shiftId, string $attDate, int $leaveTypeId, int $leaveId
    ): void {
        // ✅ header info: sector+shift+date (shift header এ আছে)
        $info = DB::table('new_attendance_infos')
            ->where('sectorId', $sectorId)
            ->where('shiftId', $shiftId)
            ->whereDate('attDate', $attDate)
            ->lockForUpdate()
            ->first();

        if (!$info) return; // attendance batch not created => skip

        // ✅ details: ONLY by (newAttendanceId + employeeId + attDate)
        // shiftId details এ না থাকলেও সমস্যা নাই কারণ batch already fixed by header id
        $detail = DB::table('new_attendance_details')
            ->where('newAttendanceId', $info->id)
            ->where('employeeId', $employeeId)
            ->whereDate('attDate', $attDate)
            ->lockForUpdate()
            ->first();

        if (!$detail) return; // employee row not created => skip

        $curr = strtolower(trim((string)($detail->attendanceType ?? '')));

        // ✅ only present/absent -> leave
        if (!in_array($curr, ['present','absent'], true)) return;

        DB::table('new_attendance_details')->where('id', $detail->id)->update([
            'attendanceType' => 'Leave',
            'newLeaveTypeId' => $leaveTypeId > 0 ? $leaveTypeId : null,
            'refTable'       => 'leaves',
            'refId'          => $leaveId,
            'note'           => 'Updated by leave approval',
            'updated_at'     => now(),
        ]);

        // ✅ recalc header counts from details rows (same batch)
        $counts = DB::table('new_attendance_details')
            ->selectRaw("
                SUM(LOWER(attendanceType)='present') as presentCount,
                SUM(LOWER(attendanceType)='absent')  as absentCount,
                SUM(LOWER(attendanceType)='leave')   as leaveCount,
                SUM(LOWER(attendanceType)='holiday') as holidayCount
            ")
            ->where('newAttendanceId', $info->id)
            ->first();

        DB::table('new_attendance_infos')->where('id', $info->id)->update([
            'presentCount' => (int)($counts->presentCount ?? 0),
            'absentCount'  => (int)($counts->absentCount ?? 0),
            'leaveCount'   => (int)($counts->leaveCount ?? 0),
            'holidayCount' => (int)($counts->holidayCount ?? 0),
            'updated_at'   => now(),
        ]);
    }
}
