<?php

namespace App\Services\Payroll;

use App\Models\EmployeeFacility;
use App\Models\EmployeeTransfer;
use App\Models\Loan;
use App\Models\LoanPayment;
use App\Models\MessDeposit;
use App\Models\Payroll;
use App\Models\Punishment;
use App\Models\ProvidentFund;
use App\Models\Sector;
use Carbon\Carbon;

use App\Services\Payroll\AttendanceService;
use App\Services\Payroll\AttendanceFarmService;
use App\Services\Payroll\LoanService;
use App\Services\Payroll\MealService;
use App\Services\Payroll\ProvidentFundService;
use App\Services\Payroll\MessDepositService;
use Exception;
use Illuminate\Support\Facades\DB;

class PayrollService
{
  public function test()
  {
    return 'test';
  }

  public function execute($month, $sectorId)
  {
    // Validation
    $doesExist = DB::table('payrolls')
      ->where('sectorId', $sectorId)
      ->where('month', $month)
      ->where('deleted_at', null)
      ->whereIn('status', ['pending', 'approved'])
      ->exists();

    if ($doesExist) {
      throw new Exception('Payroll for this sector already exists!', 400);
    }

    // query sector
    $sector = Sector::query()->find($sectorId);

    $attService = $sector->isFarm ? new AttendanceFarmService() : new AttendanceService();
    $mealSvc = new MealService();
    $loanSvc = new LoanService();

    // Salary after attendance calculation
    $empSalaryMap = $attService->calculateTotal($month, $sectorId);
    $employeeIds = $attService->getEmpIdsFromAttMap($empSalaryMap);
    if ($sector->isFarm===0) {
        $empMealCostMap = 0;
    }else {
        $empMealCostMap = $mealSvc->calculateTotal($month, $sectorId);

    }
    $loanDeduction = $loanSvc->calculateTotal($month, $sectorId, $employeeIds);
    // dd($empMealCostMap);
    // $totalPunishment = $punishmentSvc->getEmployeesPunishment($month,$employeeIds);
    $payroll = $this->generatePayroll($month, $empSalaryMap, $empMealCostMap, $employeeIds, $loanDeduction,$sectorId);

    return $payroll;
  }

  public function makeDBEntries($payroll, $sectorId, $month)
  {
    if (empty($month)) {
        throw new Exception('Month cannot be null');
    }
    $payroll2 = [];
    foreach ($payroll as $prl) {
      unset($prl['employeeName']);
      unset($prl['salary']);
      unset($prl['doj']);
    //   unset($prl['paymentMethod']);
      unset($prl['designation']);
      unset($prl['holidayDuty']);
      // unset($prl['adjustment']);
      $payroll2[] = $prl;
    }

    $now = now()->format('Y-m-d');


    $payrollsArr = [];

    foreach ($payroll2 as $prl) {
      // Insert into payrollArr with sectorId, month and all the data in $prl
      $payrollsArr[] = array_merge($prl, [
        'sectorId' => $sectorId,
        'month' => $month,
      ]);
    }

    $messDepositCount = [];
    $loanCount = [];
    $providentFundCount = [];

   $messDepositService = new MessDepositService();
    $loanPaymentService = new LoanService();
    // $providentFundService = new ProvidentFundService();

    // Validation start here
    $errors = [];

    foreach ($payroll as $prl) {
     $messDepositService->validateCreation($prl, $errors);
      $loanPaymentService->validateCreation($prl, $errors);
      // $providentFundService->validateCreation($prl, $errors);
    }

    if (count($errors) > 0) {
      return [
        'errors' => $errors
      ];
    }
    // Validation ends here

    foreach ($payroll as $prl) {
     $messDepositCount[] = $messDepositService->createOrSkip($prl, $month, $sectorId);
      $loanCount[] = $loanPaymentService->createLoanPaymentOrSkip($prl, $month, $sectorId);
    //   $providentFundCount[] = $providentFundService->createOrSkip($prl, $month, $sectorId);
      // $providentFundCount = 0;
    //   $loanCount = 0;
    }


    foreach ($payrollsArr as $item) {
      $payroll = new Payroll();
      $payroll->employeeId = $item['employeeId'];
      $payroll->houses = $item['houses'];
      $payroll->basics = $item['basics'];
      $payroll->medicals = $item['medicals'];
      $payroll->foods = $item['foods'];
      $payroll->sGross = $item['sGross'];
      $payroll->absentDays = $item['absentDays'];
      $payroll->presentDays = $item['presentDays'];
      $payroll->holidays = $item['holidays'];
      $payroll->leaves = $item['leaves'];
      $payroll->absenceDeduction = $item['absenceDeduction'];
      $payroll->providentFund = $item['providentFund'];
      $payroll->serviceBill = $item['serviceBill'];
      $payroll->loan = $item['loan'];
      $payroll->tax = $item['tax'];
      $payroll->punishment = $item['punishment'];
      $payroll->mess = $item['mess'];
      $payroll->messDeposit = $item['messDeposit'];
      $payroll->netSalary = $item['netSalary'];
      $payroll->netPay = $item['netPay'];
      $payroll->netReceivable = $item['netReceivable'];
      $payroll->others = $item['others'];
      $payroll->adjustment = $item['adjustment'];
      $payroll->paymentMethod = $item['paymentMethod'];
      $payroll->sectorId = $sectorId;
      $payroll->month = $month;
      $payroll->crBy = auth()->id();

      $payroll->save();
    }

    $payrollsAdded = Payroll::where('month', $month)->where('sectorId', $sectorId)->get();

    return [
      'payrolls' => $payrollsAdded,
      'messDeposit' => $messDepositCount,
      'loan' => $loanCount
    //   'providentFund' => $providentFundCount
    ];
  }

  private function getServiceBill($month, $joiningDate, $bill) {
    $month = Carbon::parse($month)->format('Y-m');
    $fifteen = $month . "-15";

    $fifteenParsed = Carbon::parse($fifteen);
    $jDate = Carbon::parse($joiningDate);

    return $jDate->isAfter($fifteenParsed) ? 0 : $bill;
  }

private function generatePayroll($month, $salary, $meal, $employeeIds, $loan,$sectorId)
{
    // Get the facilities
    $facilities = EmployeeFacility::with(['employee', 'designation'])
        ->whereIn('employeeId', $employeeIds)
        ->where('sectorId', $sectorId)

        ->get();

    $payrollArr = [];
// dd( $facilities );
    $pfSvc = new ProvidentFundService();
    $messDepositSvc = new MessDepositService();
    $messDepositMap = $messDepositSvc->calculateDeposits($facilities,$month);
    // Get punishments for the specified month and employee IDs
    $punishments = Punishment::whereIn('employeeId', $employeeIds)
        ->whereMonth('date', '=', Carbon::parse($month)->month)
        ->whereYear('date', '=', Carbon::parse($month)->year)
        ->where('status', 'approved')
        ->get();

    // Map punishments by employee ID
    $punishmentMap = [];
    foreach ($punishments as $punishment) {
        if (!isset($punishmentMap[$punishment->employeeId])) {
            $punishmentMap[$punishment->employeeId] = 0;
        }
        $punishmentMap[$punishment->employeeId] += $punishment->punishmentAmount;
    }

    foreach ($facilities as $fac) {
        $employeeId = $fac->employeeId;

        // Get the total punishment amount for the employee
        $totalPunishment = isset($punishmentMap[$employeeId]) ? $punishmentMap[$employeeId] : 0;

        $prl = [
            'salary' => $salary[$employeeId]['salary'],
            'presentDays' => $salary[$employeeId]['presentDays'],
            'holidayDuty' => $salary[$employeeId]['holidayDuty'],
            'holidays' => $salary[$employeeId]['holidays'],
            'leaves' => $salary[$employeeId]['leaves'],
            'employeeId' => $employeeId,
            'employeeName' => $fac->employee->first_name . " " . $fac->employee->last_name . " (" . $fac->employee->emp_id . ")",
            'houses' => $fac->houses ?? 0,
            'basics' => $fac->basics ?? 0,
            'medicals' => $fac->medicals ?? 0,
            'foods' => $fac->foods ?? 0,
            'sGross' => $fac->sGross ?? 0,
            'doj' => $fac->employee->doj,
            'designation' => $fac->designation?->name,
            'paymentMethod' => $fac->paymentMethod,
            'absentDays' => $salary[$employeeId]['absentDays'],
            'absenceDeduction' => $salary[$employeeId]['salaryCut'],
            'providentFund' => $pfSvc->apply($fac, $month),
            'serviceBill' => strtolower($fac->quarter) === 'yes' ? $this->getServiceBill($month, $fac->employee->doj, $fac->serviceBill) : 0,
            'loan' => isset($loan[$employeeId]) ? $loan[$employeeId] : 0,
            'tax' => $fac->tax ?? 0,
            'punishment' => $totalPunishment,
            'mess' => isset($meal[$employeeId]) ? $meal[$employeeId] : 0,
            'messDeposit' => $messDepositMap[$employeeId],
            'others' => $fac->others ?? 0,
            'adjustment' => 0,
            'othersPayable' => $fac->othersPayable ?? 0,
        ];

        $netSalary = $salary[$employeeId]['salary'] - $prl['providentFund'];
        $netPay = $netSalary - $prl['tax'] - $prl['serviceBill'] - $prl['loan'] - $prl['punishment']- $prl['messDeposit'];
        $netReceivable = $netPay - $prl['mess'] ;

        $prl['netSalary'] = $netSalary;
        $prl['netPay'] = $netPay;
        $prl['netReceivable'] = $netReceivable;

        $payrollArr[] = $prl;
    }

    return $payrollArr;
}


  public function getAllEmployees($sectorId, $month)
  {
    $startOfMonth = Carbon::parse($month)->startOfMonth();
    $endOfMonth = $startOfMonth->copy()->endOfMonth();

    // Query EmployeeFacility table for employee IDs
    $employeeFacilities = EmployeeFacility::query()
      ->where('sectorId', $sectorId)
      ->select();

    // Query EmployeeTransfer table for employee IDs
    $employeeTransfers = EmployeeTransfer::query()
      ->where('sectorId', $sectorId)
      ->whereBetween('transferDate', [$startOfMonth, $endOfMonth])
      ->where('status', 'approved')
      ->select();

    // Combine the queries and get unique employee IDs
    $uniqueEmployeeIds = $employeeFacilities->union($employeeTransfers)
      ->distinct()
      ->pluck('employeeId');

    $mappedFacArr = [];
    $mappedTransferArr = [];

    foreach ($employeeFacilities as $fac) {
      $mappedFacArr[$fac->employeeId] = $fac;
    }

    foreach ($employeeTransfers as $trx) {
      if (isset($trx->facilityDetails)) {
        $mappedTransferArr[$trx->employeeId] = json_decode($trx->facilityDetails);
      }
    }

    // Construct an employee-salary map
    // [ 'employeeId': data ]
    $empSalaryReference = [];

    foreach ($uniqueEmployeeIds as $empId) {
      // Get employee salary first from the facilities array

      // Then get it from the transfer
    }

    return $uniqueEmployeeIds;
  }

  public function approvePayroll($month, $sectorId, $status)
  {
    $payrollId = $month . "-" . $sectorId;

    // Query the payrolls with the month and the sectorId
    $payrolls = Payroll::where('month', $month)
      ->where('sectorId', $sectorId)
      ->get();

    // // Query the provident funds
    // $providentFunds = ProvidentFund::where('month', $month)
    //   ->where('payrollId', $payrollId)
    //   ->where('status', 'pending')
    //   ->get();

    // Query the mess deposits
    $messDeposits = MessDeposit::where('payrollId', $payrollId)
      ->where('status', 'pending')
      ->get();
    // Query the Punishment deposits
    // $punishmentInfo = Punishment::where('status', 'approved')
    // ->get();

    // foreach ($punishmentInfo as $pupayment) {
    //     if ($status == 'approved') {
    //       $pupaymentID = $pupayment->employeeId;
    //       $lastApprovedDeposit = Punishment::query()
    //       ->where('employeeId', $pupayment->employeeId)
    //       ->where('status', 'approved')
    //       ->latest()
    //       ->first();
    //       $loan = Punishment::find($pupaymentID);

    //         $loan->status = 'paid';
    //         $loan->save();

    //     }

    //   }

    // Query the loan payments
    $loanPayments = LoanPayment::where('payrollId', $payrollId)
      ->where('status', 'pending')
      ->get();

    // For example, you might want to mark them as approved in the database
    foreach ($payrolls as $payroll) {
      $payroll->status = $status;
      $payroll->appBy = auth()->id();
      $payroll->save();
    }

    // foreach ($providentFunds as $fund) {
    //   $fund->status = $status;
    //   $fund->appBy = auth()->id();
    //   $fund->save();
    // }

    foreach ($messDeposits as $deposit) {
      if ($status == 'approved') {
        $lastApprovedDeposit = MessDeposit::query()
          ->where('employeeId', $deposit->employeeId)
          ->where('status', 'approved')
          ->latest()
          ->first();

        $totalDepAmount = 0;

        $totalDepAmount = $lastApprovedDeposit && isset($lastApprovedDeposit->totalDepAmount) ?
          $lastApprovedDeposit->totalDepAmount + $deposit->dAmount : $deposit->dAmount;

        $deposit->status = $status;
        $deposit->totalDepAmount = $totalDepAmount;
      } else {
        $deposit->status = $status;
      }

      $deposit->appBy = auth()->id();
      $deposit->save();
    }

    foreach ($loanPayments as $payment) {
      if ($status == 'approved') {
        $loanId = $payment->loanId;

        $loan = Loan::find($loanId);

        $targetAmount = $loan->amount + (($loan->amount * $loan->interestPercentage) / 100);

        if ($payment->amountPaidSoFar >= $targetAmount) {
          $loan->status = 'paid';
          $loan->save();
        }
      }

      $payment->status = $status;
      $payment->appBy = auth()->id();
      $payment->save();
    }

    return "Payroll approved";
  }
}
