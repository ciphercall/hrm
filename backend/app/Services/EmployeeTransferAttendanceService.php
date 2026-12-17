<?php

namespace App\Services;

use Carbon\Carbon;
use App\Models\Attendance;           // OLD
use App\Models\NewAttendanceInfo;    // NEW header
use App\Models\NewAttendanceDetail;  // NEW details

class EmployeeTransferAttendanceService
{
  /**
   * $policy:
   *  - 'move_all'         => (আপনার আগের move logic রাখতে পারেন)
   *  - 'header_overlap'   => ✅ NEW RULE: new sector এ যে date গুলোর header আছে শুধু সেগুলোই থাকবে
   */
  public function rebindCurrentMonthByTransfer($transfer, bool $moveWholeMonth = true, bool $touchOldTable = true, string $policy = 'move_all'): void
  {
    $empId       = (int)$transfer->employeeId;
    $companyId   = (int)$transfer->companyId;
    $newSectorId = (int)$transfer->sectorId;
    $newShiftId  = (int)$transfer->shiftId;

    $effective = $this->dateKey($transfer->transferDate ?? $transfer->updated_at);

    $start = $moveWholeMonth
      ? Carbon::parse($effective)->startOfMonth()->toDateString()
      : $effective;

    $end = Carbon::parse($effective)->endOfMonth()->toDateString();

    if ($policy === 'header_overlap') {
      $this->applyHeaderOverlapPolicy($empId, $companyId, $newSectorId, $newShiftId, $start, $end, $touchOldTable);
      return;
    }

    // চাইলে এখানে আপনার আগের "full move" policy রাখতে পারেন
  }

  /**
   * ✅ RULE:
   * 1) new sector এ যে দিনগুলোতে new_attendance_infos header আছে -> allowedDates
   * 2) employee-এর old sector attendance:
   *    - date allowed হলে -> new sector header এ move/copy
   *    - date allowed না হলে -> delete (bad)
   * 3) allowedDates একটাও না থাকলে -> employee-এর old attendance সব delete, নতুনে কিছু add হবে না
   */
  private function applyHeaderOverlapPolicy(
    int $empId,
    int $companyId,
    int $newSectorId,
    int $newShiftId,
    string $start,
    string $end,
    bool $touchOldTable
  ): void
  {
    // ✅ Step-1: new sector এ যে dates এ attendance sheet/header আছে (other employees এর জন্য)
    $infos = NewAttendanceInfo::where('companyId', $companyId)
      ->where('sectorId', $newSectorId)
      ->whereBetween('attDate', [$start, $end])
      ->lockForUpdate()
      ->get(['id', 'attDate', 'shiftId']);

    // date => infoId (একই date এ একাধিক header থাকলে transfer shift কে prefer)
    $map = [];
    foreach ($infos as $info) {
      $d = $this->dateKey($info->attDate);
      if (!isset($map[$d])) {
        $map[$d] = ['id' => (int)$info->id, 'shiftId' => (int)$info->shiftId];
      } else {
        // prefer same shiftId as transfer
        if ((int)$map[$d]['shiftId'] !== $newShiftId && (int)$info->shiftId === $newShiftId) {
          $map[$d] = ['id' => (int)$info->id, 'shiftId' => (int)$info->shiftId];
        }
      }
    }

    $allowedDates = array_keys($map);

    // ✅ Requirement: new sector এ একদিনও header না থাকলে -> কিছু add হবে না, সব bad (old delete)
    if (count($allowedDates) === 0) {
      $this->deleteEmployeeDetailsInRangeExceptNewSector($empId, $start, $end, $newSectorId, $touchOldTable);
      return;
    }

    // ✅ Step-2: employee-এর সব details (new sector ছাড়া) এই মাসে
    $details = NewAttendanceDetail::where('employeeId', $empId)
      ->whereBetween('attDate', [$start, $end])
      ->where('sectorId', '!=', $newSectorId)
      ->lockForUpdate()
      ->get();

    $touchedInfoIds = [];
    $moveOldPairs   = []; // [['date'=>..., 'refId'=>..., 'tgtShift'=>...], ...]
    $removeOldIds   = [];

    foreach ($details as $d) {
      $attDate = $this->dateKey($d->attDate);

      $oldInfoId = (int)$d->newAttendanceId;
      $touchedInfoIds[] = $oldInfoId;

      // date allowed না হলে => delete (bad)
      if (!isset($map[$attDate])) {
        if ((string)$d->refTable === 'attendances' && !empty($d->refId)) {
          $removeOldIds[] = (int)$d->refId;
        }
        $d->delete();
        continue;
      }

      // ✅ date allowed => new sector header এ move/copy
      $tgtInfoId  = (int)$map[$attDate]['id'];
      $tgtShiftId = (int)$map[$attDate]['shiftId'];
      $touchedInfoIds[] = $tgtInfoId;

      // new sector এ এই date এ employee already আছে? -> তাহলে oldটা delete
      $exists = NewAttendanceDetail::where('employeeId', $empId)
        ->where('attDate', $attDate)
        ->where('newAttendanceId', $tgtInfoId)
        ->first();

      if ($exists) {
        if ((string)$d->refTable === 'attendances' && !empty($d->refId)) {
          $removeOldIds[] = (int)$d->refId;
        }
        $d->delete();
        continue;
      }

      // move row
      $srcOldRefId = ((string)$d->refTable === 'attendances') ? (int)$d->refId : null;

      $d->newAttendanceId = $tgtInfoId;
      $d->sectorId        = $newSectorId;
      $d->attDate         = $attDate;
      $d->source          = 'transfer'; // enum এ transfer যোগ করা থাকলে OK
      $d->note            = $srcOldRefId ? ('moved by transfer from attendances#' . $srcOldRefId) : $d->note;
      $d->save();

      // একই date এ employee-এর অন্য sector row থাকলে delete (no double)
      NewAttendanceDetail::where('employeeId', $empId)
        ->where('attDate', $attDate)
        ->where('sectorId', '!=', $newSectorId)
        ->delete();

      // OLD table sync (optional)
      if ($touchOldTable && $srcOldRefId) {
        $moveOldPairs[] = ['date' => $attDate, 'refId' => $srcOldRefId, 'tgtShift' => $tgtShiftId];
      }
    }

    // ✅ OLD table: remove-only (deleted ones)
    if ($touchOldTable && count($removeOldIds) > 0) {
      $removeOldIds = array_values(array_unique($removeOldIds));
      foreach ($removeOldIds as $rid) {
        $this->removeEmployeeFromOldAttendanceById($empId, (int)$rid);
      }
    }

    // ✅ OLD table: move (remove from old + add into new sector row) for allowed dates
    if ($touchOldTable && count($moveOldPairs) > 0) {
      foreach ($moveOldPairs as $p) {
        $this->moveEmployeeInOldAttendances(
          $empId,
          (string)$p['date'],
          (int)$p['refId'],
          $newSectorId,
          (int)$p['tgtShift']
        );
      }
    }

    // ✅ recalc touched headers + empty হলে delete
    $touchedInfoIds = array_values(array_unique($touchedInfoIds));
    foreach ($touchedInfoIds as $infoId) {
      $this->recalcNewInfoCounts((int)$infoId);
      $this->deleteNewInfoIfEmpty((int)$infoId);
    }
  }

  /**
   * allowedDates একটাও না থাকলে: employee-এর old sector attendance সব bad
   */
  private function deleteEmployeeDetailsInRangeExceptNewSector(int $empId, string $start, string $end, int $newSectorId, bool $touchOldTable): void
  {
    $rows = NewAttendanceDetail::where('employeeId', $empId)
      ->whereBetween('attDate', [$start, $end])
      ->where('sectorId', '!=', $newSectorId)
      ->lockForUpdate()
      ->get();

    $touchedInfoIds = [];
    $removeOldIds = [];

    foreach ($rows as $r) {
      $touchedInfoIds[] = (int)$r->newAttendanceId;
      if ($touchOldTable && (string)$r->refTable === 'attendances' && !empty($r->refId)) {
        $removeOldIds[] = (int)$r->refId;
      }
      $r->delete();
    }

    if ($touchOldTable && count($removeOldIds) > 0) {
      $removeOldIds = array_values(array_unique($removeOldIds));
      foreach ($removeOldIds as $rid) {
        $this->removeEmployeeFromOldAttendanceById($empId, (int)$rid);
      }
    }

    $touchedInfoIds = array_values(array_unique($touchedInfoIds));
    foreach ($touchedInfoIds as $infoId) {
      $this->recalcNewInfoCounts((int)$infoId);
      $this->deleteNewInfoIfEmpty((int)$infoId);
    }
  }

  private function dateKey($v): string
  {
    if ($v instanceof \DateTimeInterface) {
      return Carbon::instance($v)->toDateString();
    }
    return Carbon::parse((string)$v)->toDateString();
  }

  private function recalcNewInfoCounts(int $infoId): void
  {
    $row = NewAttendanceDetail::where('newAttendanceId', $infoId)
      ->selectRaw("
        SUM(CASE WHEN LOWER(attendanceType)='present' THEN 1 ELSE 0 END) AS p,
        SUM(CASE WHEN LOWER(attendanceType)='absent' THEN 1 ELSE 0 END) AS a,
        SUM(CASE WHEN LOWER(attendanceType)='leave' OR newLeaveTypeId IS NOT NULL THEN 1 ELSE 0 END) AS l,
        SUM(CASE WHEN LOWER(attendanceType)='holiday' OR holidayId IS NOT NULL THEN 1 ELSE 0 END) AS h
      ")
      ->first();

    $info = NewAttendanceInfo::find($infoId);
    if (!$info) return;

    $info->presentCount = (int)($row->p ?? 0);
    $info->absentCount  = (int)($row->a ?? 0);
    $info->leaveCount   = (int)($row->l ?? 0);
    $info->holidayCount = (int)($row->h ?? 0);
    $info->save();
  }

  private function deleteNewInfoIfEmpty(int $infoId): void
  {
    $cnt = NewAttendanceDetail::where('newAttendanceId', $infoId)->count();
    if ($cnt === 0) {
      NewAttendanceInfo::where('id', $infoId)->delete();
    }
  }

  // ---------- OLD TABLE HELPERS ----------

  private function removeEmployeeFromOldAttendanceById(int $empId, int $attendanceId): void
  {
    $src = Attendance::lockForUpdate()->find($attendanceId);
    if (!$src) return;

    $arr = json_decode($src->attendance, true) ?: [];
    $newArr = [];
    $removed = false;

    foreach ($arr as $item) {
      $itemEmpId = (string)($item['employeeId'] ?? '');
      if (!$removed && $itemEmpId === (string)$empId) {
        $removed = true;
        continue;
      }
      $newArr[] = $item;
    }

    if (!$removed) return;

    $src->attendance = json_encode($newArr);
    $this->recalcOldCounts($src);

    if (count($newArr) === 0) $src->delete(); else $src->save();
  }

  private function moveEmployeeInOldAttendances(int $empId, string $date, int $sourceAttendanceId, int $newSectorId, int $newShiftId): void
  {
    $date = $this->dateKey($date);

    $src = Attendance::lockForUpdate()->find($sourceAttendanceId);
    if (!$src) return;

    $srcArr = json_decode($src->attendance, true) ?: [];
    $picked = null;

    $newSrcArr = [];
    foreach ($srcArr as $item) {
      $itemEmpId = (string)($item['employeeId'] ?? '');
      if ($itemEmpId === (string)$empId && $picked === null) {
        $picked = $item;
        continue;
      }
      $newSrcArr[] = $item;
    }
    if ($picked === null) return;

    $tgt = Attendance::firstOrCreate(
      ['date' => $date, 'sectorId' => $newSectorId, 'shiftId' => $newShiftId],
      [
        'presentCount' => 0,
        'absentCount'  => 0,
        'leaveCount'   => 0,
        'holidayCount' => 0,
        'attendance'   => json_encode([]),
        'status'       => $src->status ?? 'approved',
        'crBy'         => auth()->id(),
        'appBy'        => auth()->id(),
      ]
    );

    $tgtArr = json_decode($tgt->attendance, true) ?: [];
    $exists = false;
    foreach ($tgtArr as $t) {
      if ((string)($t['employeeId'] ?? '') === (string)$empId) { $exists = true; break; }
    }
    if (!$exists) $tgtArr[] = $picked;

    $src->attendance = json_encode($newSrcArr);
    $tgt->attendance = json_encode($tgtArr);

    $this->recalcOldCounts($src);
    $this->recalcOldCounts($tgt);

    if (count($newSrcArr) === 0) $src->delete(); else $src->save();
    $tgt->save();
  }

  private function recalcOldCounts(Attendance $att): void
  {
    $arr = json_decode($att->attendance, true) ?: [];
    $p=$a=$l=$h=0;

    foreach ($arr as $it) {
      $t = strtolower(trim((string)($it['attendanceType'] ?? '')));
      if ($t === 'present') $p++;
      elseif ($t === 'absent') $a++;
      elseif ($t === 'leave') $l++;
      elseif ($t === 'holiday') $h++;
    }

    $att->presentCount = $p;
    $att->absentCount  = $a;
    $att->leaveCount   = $l;
    $att->holidayCount = $h;
  }
}
