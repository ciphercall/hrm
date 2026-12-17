<?php

namespace App\Services\Attendance;

use App\Models\Attendance;
use Illuminate\Support\Facades\DB;
class EmployeeTrackService
{
//   public function trackWithRange($from, $to, $employeeId, $sectorId)
//   {
//     // get record of all the attendance of the sector, orderBy date
//     $attendances = Attendance::query()
//       ->whereBetween('date', [$from, $to])
//       ->where('sectorId', $sectorId)
//       ->orderBy('date', 'ASC')
//       ->get();

//     $collection = [];

//     foreach ($attendances as $attendance) {
//       $attData = json_decode($attendance->attendance, true);
//       $attType = '-';

//       foreach ($attData as $individualAttInfo) {
//         if ($individualAttInfo['employeeId'] == $employeeId) {
//           $attType = $individualAttInfo['attendanceType'];
//         }
//       }

//       $temp = [
//         'attendanceId' => $attendance->id,
//         'attType' => $attType,
//         'date' => $attendance->date
//       ];

//       $collection[] = $temp;
//     }

//     return $collection;
//   }

public function trackWithRange($from, $to, $employeeId, $sectorId)
{
  // get record of all the attendance of the sector, orderBy date
  $attendances = Attendance::query()
    ->whereBetween('date', [$from, $to])
    ->where('sectorId', $sectorId)
    ->orderBy('date', 'ASC')
    ->get();

  $collection = [];

  foreach ($attendances as $attendance) {
    $attData = json_decode($attendance->attendance, true);
    $attType = '-';

    foreach ($attData as $individualAttInfo) {
      if ($individualAttInfo['employeeId'] == $employeeId) {
        $attType = $individualAttInfo['attendanceType'];
      }
    }

    //  leave validation check employee on this date
    $hasLeave = DB::table('leaves')
    ->where('employeeId', $employeeId)
    ->whereDate('startDate', '<=', $attendance->date)
    ->whereDate('endDate', '>=', $attendance->date)
    ->where('status', 'approved')
    ->whereNull('deleted_at')
    ->exists();

    $temp = [
      'attendanceId' => $attendance->id,
      'attType' => $attType,
      'date' => $attendance->date,
      'hasLeave' => $hasLeave,
    ];

    $collection[] = $temp;
  }

  return $collection;
}
}