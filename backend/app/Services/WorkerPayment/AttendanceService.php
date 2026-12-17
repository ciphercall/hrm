<?php

namespace App\Services\WorkerPayment;

use App\Models\ContractWorkerAttendanceMealDetails;
use App\Models\ContractWorkerMealAttendance;

class AttendanceService {
  public function aggregateAttendance($dateFrom, $dateTo, $sectorIds = [], $workerType = '') {
    $attendanceRecords = ContractWorkerMealAttendance::with(['mealAttendanceDetails'])
      ->whereBetween('cwDate', [$dateFrom, $dateTo])
      ->where('status', 'approved')
      ->whereIn('sectorId', $sectorIds)
      ->orderBy('cwDate')
      ->get();

    // dd($attendanceRecords);

    $workerMap = [];

    foreach($attendanceRecords as $record) {
      $details = $record->mealAttendanceDetails;
      foreach($details as $detail) {
        $workerId = $detail->conWorkerId;
        $mealCount = $detail->breakfast + $detail->lunch + $detail->dinner;
        $attendanceType = $detail->workAttendance;
        $date = $detail->cwDate;

        if(!isset($workerMap[$workerId])) {
          // create an object and store
          $temp = [
            'workerId' => $workerId,
            'attendance' => [],
            'meal' => [],
            'totalPresent' => 0,
            'totalMeals' => 0
          ];

          $workerMap[$workerId] = $temp;
        }

        $workerMap[$workerId]['attendance'][] = [ 'date' => $date, 'attendanceType' => $attendanceType ];
        $workerMap[$workerId]['meal'][] = [ 'date' => $date, 'count' => $mealCount ];
        $workerMap[$workerId]['totalPresent'] +=$attendanceType;
        $workerMap[$workerId]['totalMeals'] += $mealCount;
      }
    }

    // Convert the associative array into a normal array
    $resultArray = [];
    foreach ($workerMap as $key => $value) {
        $resultArray[] = $value;
    }

    // Return the array
    return $resultArray;
  }
}

