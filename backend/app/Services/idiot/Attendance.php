<?php
namespace App\Services\Idiot; 

use App\Models\EmployeeFacility;
use App\Models\Holiday;
use App\Models\Leave;
use Carbon\Carbon;

use Illuminate\Support\Facades\DB;

class Attendance
{
  private $payrollService;

  // public function __construct()
  // {
  //     $this->payrollService = new PayrollService();
  // }

  public function main() {
    return 'php is dogshit'; 
  }

  public function calculateTotal($month, $sectorId)
  {
    // query table with month and sectorId 
    // countsMap = countAttendance() 

    // leavesMap = aggregateLeaves() 

    // unpaidDays = countUnpaidDays() 

    // workingDays = getWorkingDays() 
  }

  private function countAttendance($attCollection)
  {
    $empMap = [];

    foreach ($attCollection as $record) {
      $attendance = json_decode($record['attendance'], true);

      $mapLen = 0;

      foreach ($attendance as $detail) {
        $empIdInt = (int)explode("-", $detail['empId'])[1];
        $mapLen++;

        if (!isset($empMap[$empIdInt])) {
          $empMap[$empIdInt] = [
            'Present' => 0,
            'Absent' => 0,
            'Leave' => 0,
            'Holiday' => 0
          ];
        }

        $empMap[$empIdInt]['attendanceType'] += 1;
      }
    }

    $empArray = [];

    foreach ($empMap as $empId => $counts) {
      // For each employee ID, add the attendance details to the associative array
      $empArray[$empId] = $counts;
    }

    return $empArray;
  }

  private function aggregateLeaves($month, $employeeIds)
  {
    $startOfMonth = Carbon::parse($month)->startOfMonth();
    $endOfMonth = $startOfMonth->copy()->endOfMonth();

    $leavesGroupedByEmployeeId = Leave::with('leaveType')
      ->whereIn('employeeId', $employeeIds) 
      ->where(function ($query) use ($startOfMonth, $endOfMonth) {
        $query->whereBetween('startDate', [$startOfMonth, $endOfMonth])
          ->orWhereBetween('endDate', [$startOfMonth, $endOfMonth]);
      })
      ->get()
      ->groupBy('employeeId');

    $leavesGroupedByEmployeeId = $leavesGroupedByEmployeeId->map(function ($leaves, $employeeId) {
      return [
        'employeeId' => $employeeId,
        'leaves' => $leaves->map(function ($leave) {
          return [
            'isPaid' => $leave->leaveType->lName,
            'startDate' => $leave->startDate,
            'endDate' => $leave->endDate
          ];
        }),
      ];
    });

    $reducedLeaves = $this->reduceLeaves($leavesGroupedByEmployeeId);
    return $reducedLeaves; 
  }

  private function reduceLeaves($leavesGroupedByEmployeeId)
  {
    $employeeUnpaidLeaveSum = $leavesGroupedByEmployeeId->map(function ($leaves, $employeeId) {
      $unpaidLeaveDays =  0;


      foreach ($leaves as $leave) {
        if (!$leave->isPaid) {
          $leaveDays = Carbon::parse($leave->endDate)->diffInDays(Carbon::parse($leave->startDate)) + 1;
          $unpaidLeaveDays += $leaveDays;
        }
      }

      return [
        'employeeId' => $employeeId,
        'unpaidLeaveDays' => $unpaidLeaveDays,
      ];
    });    
  
    // Minimizing the array 
    $result = [];  
    foreach ($employeeUnpaidLeaveSum as $item) {
        $result[$item['employeeId']] = $item['unpaidLeaveDays'];
    }
    return $result;
  }

  private function countUnpaidDays($countsMap, $leavesMap)
{
    $unpaidDays = [];

    // Iterate over each counts object on the counts map
    foreach ($countsMap as $employeeId => $counts) {
        $unpaidDaysForEmployee =  0;


        if (isset($leavesMap[$employeeId])) {
            $unpaidDaysForEmployee += $leavesMap[$employeeId];
        }

        $unpaidDaysForEmployee += $counts['Absent'];

        $unpaidDays[$employeeId] = $unpaidDaysForEmployee; 
    }

    return $unpaidDays;
}


  private function getWorkingDays($month)
  {
    $date = Carbon::parse($month);
    $year = $date->year;
    $month = $date->month;
    
    $firstDayOfMonth = Carbon::create($year, $month,  1);
    $lastDayOfMonth = Carbon::create($year, $month, $date->daysInMonth);

    $numOfHolidays = Holiday::query()
      ->where('startDate', '>=', $firstDayOfMonth->format('Y-m-d'))
      ->where('endDate', '<=', $lastDayOfMonth->format('Y-m-d'))
      ->count();

    $workingDays = $lastDayOfMonth->diffInDays($firstDayOfMonth) - $numOfHolidays;
    return $workingDays;
  }


  private function calculateSalary($month, $sectorId, $leavesMap)
  {
    $numOfWorkDays = $this->getWorkingDays($month, $sectorId);
    $employeeSalaryMap = $this->payrollService->getAllEmployees($sectorId, $month);

    // salaryEmployeeArr = []

    // for each employees
    // dailySalary = facilities?.sGross / numOfworkingDays
    // salaryEmployeeArr[] = [empId, salaryEarned = getSalaryEarned(numOfWorkDays, presentDays, unpaidDays, gross) ]
  }

  private function getSalaryEarned($numOfWorkDays, $presentDays, $nonPayableDays, $gross)
  {
    if ($presentDays >= $numOfWorkDays) {
      return $gross;
    } else {
      $dailySalary = $gross / $numOfWorkDays;
      $gross = $gross - $nonPayableDays * $dailySalary;

      return $gross;
    }
  }
}
