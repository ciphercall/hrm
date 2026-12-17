<?php

namespace App\Services\Payroll;

use App\Models\Attendance;
use App\Models\EmployeeFacility;
use App\Models\Holiday;
use App\Models\Leave;
use Carbon\Carbon;

use App\Services\Payroll\PayrollService;
use Exception;
use Illuminate\Support\Facades\DB;

class AttendanceFarmService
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

      // dd($attendances);

      $countsMap = $this->countAttendance($attendances);
    //   dd($countsMap);
      $employeeIds = $this->getEmpIdsFromAttMap($countsMap);

      $unpaidLeaveDaysSumMap = $this->aggregateLeaves($month, $employeeIds);

      // Updatet counts map containing present days and sum of unpaid days
      $updatedCountsMap = $this->countUnpaidDays($countsMap, $unpaidLeaveDaysSumMap);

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

  private function countAttendance($attCollection)
  {
    $empMap = [];

    foreach ($attCollection as $record) {
      $attendance = json_decode($record['attendance'], true);

      $mapLen = 0;

      foreach ($attendance as $detail) {
        $empIdInt = $detail['employeeId'];
        $mapLen++;

        if (!isset($empMap[$empIdInt])) {
          $empMap[$empIdInt] = [
            'Present' => 0,
            'Absent' => 0,
            'Leave' => 0,
            'Holiday' => 0,
            'NULL' => 0,
             null => 0


          ];
        }

        $validTypes = ['Present', 'Absent', 'Leave', 'Holiday','NULL',null];
        $isValid = in_array($detail['attendanceType'], $validTypes);

        if(!$isValid) {
          throw new Exception('Invalid attendance type' . json_encode($detail));
        }

        $empMap[$empIdInt][$detail['attendanceType']] += 1;
      }
    }

    // dd($empMap);

    $empArray = [];

    foreach ($empMap as $empId => $counts) {
      // For each employee ID, add the attendance details to the associative array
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

  private function countUnpaidDays($countsMap, $leavesMap)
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


  private function getWorkingDays($start, $end)
  {
    $workingDays = Carbon::parse($start)->diffInDays(Carbon::parse($end)) + 1;
    return $workingDays;
  }


  private function calculateSalary($employeeIds, $workingDays, $countsMap, $month)
  {
    $facilities = EmployeeFacility::query()->whereIn('employeeId', $employeeIds)->get();
    $facMap = [];

    foreach ($facilities as $fac) {
      $facMap[$fac['employeeId']] = $fac;
    }

    // return $facMap;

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
      $unpaidLeaves =$counts['UL'];
      $absentDays = $counts['Absent'] + $unpaidLeaves;

      $totalLeaveDays = $counts['Leave'];
      $paidLeaveDays = $totalLeaveDays - $unpaidLeaves;
      $payableDays = $presentDays + $paidLeaveDays;
      // New logic end

      $salaryEarned = $this->getSalaryEarned($workingDays, $payableDays, $absentDays, $total, $month);
      $salaryCut = $this->getCutSalary($workingDays, $total, $payableDays, $absentDays, $month);
      $salaryMap[$employeeId] = [
        'salary' => $salaryEarned,
        'gross' => $gross,
        'salaryCut' => $salaryCut,
        'holidays' => 0,
        'leaves' => $paidLeaveDays,
        'presentDays' => $presentDays,
        'absentDays' => $absentDays,
        'holidayDuty' => 0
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

  private function getSalaryEarned($numOfWorkDays, $payableDays, $nonPayableDays, $total, $month)
  {
    $dailySalary = $this->getDailySalary($month, $total);

    if ($payableDays >= $numOfWorkDays) {
      return $total;
    }

    return round($dailySalary * $payableDays);
  }

  private function getCutSalary($workDays, $total, $payableDays, $nonPayableDays, $month)
  {
    $dailySalary = $this->getDailySalary($month, $total);

    if ($payableDays >= $workDays) {
      return 0;
    }

    return round($nonPayableDays * $dailySalary);
  }
}
