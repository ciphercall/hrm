<?php

namespace App\Services\Payroll;

use App\Models\Attendance;
use App\Models\EmployeeFacility;
use App\Models\Holiday;
use App\Models\Leave;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use App\Services\Payroll\PayrollService;

use Illuminate\Support\Facades\DB;

class AttendanceService
{
  public function test()
  {
    return 'test';
  }

  public function calculateTotal($month, $sectorId)
  {
    try {
      $date = Carbon::parse($month);
      $start = $date->startOfMonth()->format('Y-m-d');
      $end = $date->endOfMonth()->format('Y-m-d');

      $attendancesQuery = Attendance::query()
        ->where('status', 'approved')
        ->where('sectorId', $sectorId)
        ->whereBetween('date', [$start, $end]);

      // $raw = $attendancesQuery->toSql();
      // $bindings = $attendancesQuery->getBindings();
      // return [$raw, $bindings];

      $attendances = $attendancesQuery->get();
    //   dd($attendances);

      $countsMap = $this->countAttendance($attendances);
    //   dd($countsMap);

      $employeeIds = $this->getEmpIdsFromAttMap($countsMap);
    //   dd($employeeIds);

      $unpaidLeaveDaysSumMap = $this->aggregateLeaves($month, $employeeIds);
    //   dd($employeeIds);

      // Updatet counts map containing present days and sum of unpaid days
      $updatedCountsMap = $this->countUnpaidDays($countsMap, $unpaidLeaveDaysSumMap, $month);
    //   dd($updatedCountsMap);

      $workingDays = $this->getWorkingDays($start, $end);

      $calcResult = $this->calculateSalary($employeeIds, $workingDays, $updatedCountsMap, $month);

      // return [
      //   'countsMap' => $countsMap,
      //   'unpaidLeaveDaysSumMap' => $unpaidLeaveDaysSumMap,
      //   'updatedCounts' => $updatedCountsMap,
      //   'numOfWorkingDays' => $workingDays,
      //   'calcResult' => $calcResult
      // ];

      return $calcResult;
    } catch (\Exception $e) {
      throw $e;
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

  private function countAttendanceOOO($attCollection)
  {
    $empMap = [];

    foreach ($attCollection as $record) {
      $attendance = json_decode($record['attendance'], true);
    // dd($attendance);

      $currDate = $record->date;
      $isHoliday = $this->isHoliday($currDate);

      foreach ($attendance as $detail) {
        $empIdInt = $detail['employeeId'];

        if (!isset($empMap[$empIdInt])) {
          $empMap[$empIdInt] = [
            'Present' => 0,
            'Absent' => 0,
            'Leave' => 0,
            'Holiday' => 0,
            'HP' => 0
          ];
        }

        if(!$isHoliday) {
          $empMap[$empIdInt][$detail['attendanceType']] += 1;
        } else {
          // the day is holiday
          if(strtolower($detail['attendanceType']) == 'holiday') {
            $empMap[$empIdInt][$detail['attendanceType']] += 1;
          } else {
            $empMap[$empIdInt]['HP'] += 1;
          }
        }
      }
    }

    $empArray = [];

    foreach ($empMap as $empId => $counts) {
      // For each employee ID, add the attendance details to the associative array
      $empArray[$empId] = $counts;
    }

    return $empArray;
  }
  private function countAttendance($attCollection)
  {
      $empMap = [];

      foreach ($attCollection as $record) {
          $attendance = json_decode($record['attendance'], true);

          $currDate = $record->date;
          $isHoliday = $this->isHoliday($currDate);

          foreach ($attendance as $detail) {
              $empIdInt = (string) $detail['employeeId']; // Ensure employeeId is a string
              $attendanceType = $detail['attendanceType'] ?? 'NULL'; // Default to 'NULL' if attendanceType is null

              if (!isset($empMap[$empIdInt])) {
                  $empMap[$empIdInt] = [
                      'Present' => 0,
                      'Absent' => 0,
                      'Leave' => 0,
                      'Holiday' => 0,
                      'HP' => 0,
                      'NULL' => 0  // Initialize a counter for NULL attendance type
                  ];
              }

              // Check if attendanceType is in the list of valid types or 'NULL'
              if (in_array($attendanceType, ['Present', 'Absent', 'Leave', 'Holiday', 'NULL'])) {
                  if (!$isHoliday) {
                      // Increment the attendance type on a regular day
                      $empMap[$empIdInt][$attendanceType] += 1;
                  } else {
                      // For holidays, count 'Absent' as 'Absent' rather than 'HP'
                      if ($attendanceType === 'Absent') {
                          $empMap[$empIdInt]['Absent'] += 1;
                      } elseif ($attendanceType === 'Holiday') {
                          $empMap[$empIdInt]['Holiday'] += 1;
                      } elseif ($attendanceType === 'NULL') {
                          $empMap[$empIdInt]['NULL'] += 1;
                      } else {
                          $empMap[$empIdInt]['HP'] += 1;
                      }
                  }
              }
          }
      }

      $empArray = [];
      foreach ($empMap as $empId => $counts) {
          $empArray[$empId] = $counts;
      }

      return $empArray;
  }


  public function getEmpIdsFromAttMap($attMap)
  {
    $empIds = [];

    foreach ($attMap as $key => $value) {
      $empIds[] = $key;
    }

    return $empIds;
  }

  private function aggregateLeaves($month, $employeeIds)
  {
    $start = Carbon::parse($month)->startOfMonth();
    $end = $start->copy()->endOfMonth();

    $leavesGroupedByEmployeeId = Leave::with('leaveType')
      ->whereIn('employeeId', $employeeIds)
      ->where(function ($query) use ($start, $end) {
        $query->whereBetween('startDate', [$start, $end])
          ->orWhereBetween('endDate', [$start, $end]);
      })
      ->get()
      ->groupBy('employeeId');

    $leavesGroupedByEmployeeId = $leavesGroupedByEmployeeId->map(function ($leaves, $employeeId) {
      return [
        'employeeId' => $employeeId,
        'leaves' => $leaves->map(function ($leave) {
          return [
            'isPaid' => $leave->leaveType->isPaid ? true : false,
            'startDate' => $leave->startDate,
            'endDate' => $leave->endDate
          ];
        }),
      ];
    });

    // return $leavesGroupedByEmployeeId;

    $reducedLeaves = $this->reduceLeaves($leavesGroupedByEmployeeId);
    return $reducedLeaves;
  }

  // Dependency function for aggregateLeaves function
  private function reduceLeaves($leavesGroupedByEmployeeId)
  {
    $employeeUnpaidLeaveSum = [];

    foreach ($leavesGroupedByEmployeeId as $key => $item) {
      $employeeId = $item['employeeId'];
      $leaves = $item['leaves'];

      $unpaidLeaveDays = 0;

      foreach ($leaves as $leave) {
        if (!$leave['isPaid']) {
          $leaveDays = Carbon::parse($leave['endDate'])->diffInDays(Carbon::parse($leave['startDate'])) + 1;
          $unpaidLeaveDays += $leaveDays;
        }
      }

      // Populate the map
      $employeeUnpaidLeaveSum[$employeeId] = $unpaidLeaveDays;
    }

    return $employeeUnpaidLeaveSum;
  }

  private function countUnpaidDaysold($countsMap, $leavesMap)
  {
    $unpaidDays = [];
    $updatedCountsMap = [];

    // Iterate over each counts object on the counts map
    foreach ($countsMap as $employeeId => $counts) {
      $unpaidDaysForEmployee =  0;


      if (isset($leavesMap[$employeeId])) {
        $unpaidDaysForEmployee += $leavesMap[$employeeId];
      }

      // $unpaidDaysForEmployee += $counts['Absent'];
      $unpaidDays[$employeeId] = $unpaidDaysForEmployee;

      $updatedCountsMap[$employeeId] = $counts;
      $updatedCountsMap[$employeeId]['UL'] = $unpaidDaysForEmployee;
    }

    // return $unpaidDays;
    return $updatedCountsMap;
  }

  private function countUnpaidDays(array $countsMap, array $leavesMap, string $month): array
{
    $start = \Carbon\Carbon::parse($month)->startOfMonth();
    $end   = $start->copy()->endOfMonth();
    $monthDays = $start->diffInDays($end) + 1;

    $updatedCountsMap = [];

    foreach ($countsMap as $employeeId => $counts) {

        $UL = (int) ($leavesMap[$employeeId] ?? 0);
        $counts['UL'] = $UL;


        $present = (int) ($counts['Present'] ?? 0);
        $absent  = (int) ($counts['Absent']  ?? 0);
        $leave   = (int) ($counts['Leave']   ?? 0);
        $holiday = (int) ($counts['Holiday'] ?? 0);
        $hp      = (int) ($counts['HP']      ?? 0);
        $nulls   = (int) ($counts['NULL']    ?? 0);

        $knownTotal = $present + $absent + $leave + $holiday + $hp + $nulls;

        $empty = max(0, $monthDays - $knownTotal);
        $counts['Empty'] = $empty;

        $updatedCountsMap[$employeeId] = $counts;
    }

    return $updatedCountsMap;
}


  private function getWorkingDays($start, $end)
  {
    $holidays = Holiday::query()
      ->where('startDate', '>=', $start)
      ->where('endDate', '<=', $end)
      ->get();

    $holidaysCount = 0;

    foreach ($holidays as $holiday) {
      $duration = Carbon::parse($holiday->startDate)->diffInDays(Carbon::parse($holiday->endDate)) + 1;
      $holidaysCount += $duration;
    }

    $workingDays = Carbon::parse($start)->diffInDays(Carbon::parse($end)) + 1 - $holidaysCount;
    return $workingDays;
  }

  private function calculateSalary($employeeIds, $workingDays, $countsMap, $month)
  {
    $facilities = EmployeeFacility::query()->whereIn('employeeId', $employeeIds)->get();
    $facMap = [];
// dd($countsMap);
    foreach ($facilities as $fac) {
      $facMap[$fac['employeeId']] = $fac;
    }

    // return [$employeeIds, $facMap];

    // Salary map
    $salaryMap = [];

    // for each employees
    foreach ($countsMap as $employeeId => $counts) {
      $house = (int)$facMap[$employeeId]['houses'];
      $basics = (int)$facMap[$employeeId]['basics'];

      $gross = (int)$facMap[$employeeId]['sGross'];

      $total = $gross;

      // New logic start: to count salary based on total present days and on paid leave days
      $presentDays = $counts['Present'];
      $unpaidLeaves = $counts['UL'];
      $unpaidNull = $counts['NULL'];
      $empty = $counts['Empty'];
      $absentDays = $counts['Absent'] + $unpaidNull +$empty+$unpaidLeaves;
      $holidays = $counts['Holiday'];
      $holidayDuty = $counts['HP'];

      $totalLeaveDays = $counts['Leave'];
      $paidLeaveDays = $totalLeaveDays - $unpaidLeaves;
      // New logic end
    //   $totalworkingDays= $workingDays-$unpaidNull;
      $salaryEarned = $this->getSalaryEarnedV2($workingDays, $presentDays, $absentDays, $total, $month);
      $salaryCut = round($total - $salaryEarned);

      $salaryMap[$employeeId] = [
        'salary' => $salaryEarned,
        'gross' => $gross,
        'salaryCut' => $salaryCut,
        'presentDays' => $presentDays,
        'holidays' => $holidays,
        'leaves' => $paidLeaveDays,
        'absentDays' => $absentDays,
        'holidayDuty' => $holidayDuty
      ];
    }

    return $salaryMap;
  }


  // Dependency functions for calculateSalry function
  private function getDailySalary($month, $total)
  {
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    $days = Carbon::parse($start)->diffInDays(Carbon::parse($end)) + 1;

    return round($total / $days, 2);
  }

  private function getSalaryEarnedV2($workDays, $present, $absence, $total, $month) {
    $dailySalary = $this->getDailySalary($month, $total);

    if($present >= $workDays) {
      return $total;
    }

    $earned = $total - ($dailySalary * $absence);

    return round($earned);
  }
}
