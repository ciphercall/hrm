<?php

namespace App\Services\Payroll;

use App\Models\Loan;
use App\Models\LoanPayment;
use Carbon\Carbon;

class LoanService
{
  public function test()
  {
    return 'test';
  }

  public function calculateTotal($month, $sectorId, $employeeIds)
  {
    // Loan deduction
    $empLoanMap = $this->getEmployeesWithLoan($employeeIds, $month);
    return $empLoanMap;
  }

  public function createLoanPaymentOrSkipOLD($prl, $month, $sectorId)
  {
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    if ($prl['loan'] > 0) {
      // first get the loan
      $loan = Loan::query()
        ->where('employeeId', $prl['employeeId'])
        ->whereIn('installmentType', ['monthly installment - salary', 'Monthly Installment - Salary', 'fixed', 'Fixed'])
        ->whereIn('status', ['approved', 'ongoing'])
        ->orderBy('loanAddDate', 'desc')
        ->first();

// dd( $loan);
      if (!$loan) return 0;

      $loanId = $loan ? $loan->id : 0;

      $payment = LoanPayment::where('employeeId', $prl['employeeId'])
        ->where('loanId', $loanId)
        ->latest();

      $cumulativeSum = $payment && isset($payment->amountPaidSoFar) ? $payment->amountPaidSoFar : 0;
      $cumulativeSum += $prl['loan'];

      $payrollId = $month."-".$sectorId;


      $newPayment = new LoanPayment();
      $newPayment->employeeId = $prl['employeeId'];
      $newPayment->amount = $prl['loan'];
      $newPayment->amountPaidSoFar = $cumulativeSum;
      $newPayment->loanId = $loanId;
      $newPayment->payrollId = $payrollId;
      $newPayment->status = 'pending';
      $newPayment->date = now()->format('Y-m-d');
      $newPayment->save();

      return $newPayment;
    } else {
      return 0;
    }
  }
  public function createLoanPaymentOrSkip000($prl, $month, $sectorId)
  {
      $date = Carbon::parse($month);
      $start = $date->startOfMonth()->format('Y-m-d');
      $end = $date->endOfMonth()->format('Y-m-d');

      if ($prl['loan'] > 0) {

          $loans = Loan::query()
              ->where('employeeId', $prl['employeeId'])
              ->whereIn('installmentType', ['monthly installment - salary', 'Monthly Installment - Salary', 'fixed', 'Fixed'])
              ->whereIn('status', ['approved', 'ongoing'])
              ->orderBy('loanAddDate', 'desc')
              ->get();

          if ($loans->isEmpty()) return 0;

          $totalLoanAmount = $loans->sum('installmentAmount');
          $remainingPayment = $prl['loan'];

          // যদি শুধুমাত্র একটি লোন থাকে
          if ($loans->count() == 1) {
              $loan = $loans->first();
              $loanPaymentAmount = min($remainingPayment, $loan->installmentAmount);

              $payment = LoanPayment::where('employeeId', $prl['employeeId'])
                  ->where('loanId', $loan->id)
                  ->latest()
                  ->first();

              $cumulativeSum = $payment ? $payment->amountPaidSoFar : 0;
              $cumulativeSum += $loanPaymentAmount;

              $newPayment = new LoanPayment();
              $newPayment->employeeId = $prl['employeeId'];
              $newPayment->amount = $loanPaymentAmount;
              $newPayment->amountPaidSoFar = $cumulativeSum;
              $newPayment->loanId = $loan->id;
              $newPayment->payrollId = $month . "-" . $sectorId;
              $newPayment->status = 'pending';
              $newPayment->date = now()->format('Y-m-d');
              $newPayment->save();

          } else {
              // একাধিক লোনের জন্য পেমেন্ট বিতরণ করুন
              foreach ($loans as $loan) {
                  if ($remainingPayment <= 0) break;

                  // লোনের জন্য পেমেন্টের অংশ নির্ধারণ করুন
                  $loanPaymentAmount = ($loan->installmentAmount / $totalLoanAmount) * $remainingPayment;

                  // অনুমতি দিন যে আমরা লোনের এমাউন্টের থেকে বেশি পে করতে পারি না
                  if ($loanPaymentAmount > $loan->installmentAmount) {
                      $loanPaymentAmount = $loan->installmentAmount;
                  }

                  // পেমেন্ট তৈরি বা আপডেট করুন
                  $payment = LoanPayment::where('employeeId', $prl['employeeId'])
                      ->where('loanId', $loan->id)
                      ->latest()
                      ->first();

                  $cumulativeSum = $payment ? $payment->amountPaidSoFar : 0;
                  $cumulativeSum += $loanPaymentAmount;

                  $newPayment = new LoanPayment();
                  $newPayment->employeeId = $prl['employeeId'];
                  $newPayment->amount = $loanPaymentAmount;
                  $newPayment->amountPaidSoFar = $cumulativeSum;
                  $newPayment->loanId = $loan->id;
                  $newPayment->payrollId = $month . "-" . $sectorId;
                  $newPayment->status = 'pending';
                  $newPayment->date = now()->format('Y-m-d');
                  $newPayment->save();

                  // বিতরণকৃত পেমেন্ট কমান
                  $remainingPayment -= $loanPaymentAmount;
              }
          }

          return true; // সফলভাবে পেমেন্ট প্রক্রিয়া সম্পন্ন
      } else {
          return 0; // কোনও পেমেন্ট নেই
      }
  }
  public function createLoanPaymentOrSkip555($prl, $month, $sectorId)
  {
      $date = Carbon::parse($month);
      $start = $date->startOfMonth()->format('Y-m-d');
      $end = $date->endOfMonth()->format('Y-m-d');

      if ($prl['loan'] > 0) {
          // Retrieve all loans for the employee that overlap with the specified month
          $loans = Loan::query()
              ->where('employeeId', $prl['employeeId'])
              ->whereIn('status', ['approved', 'ongoing'])
              ->whereIn('installmentType', [
                  'monthly installment - salary',
                  'Monthly Installment - Salary',
                  'fixed',
                  'Fixed'
              ])
              ->where(function ($query) use ($start, $end) {
                  $query->where(function ($subQuery) use ($start, $end) {
                      // Check if the loan's approve date and deadline overlap with the specified month
                      $subQuery->where('loanApproveDate', '<=', $end) // loanApproveDate before or within the month
                               ->where('deadlineDate', '>=', $start); // deadlineDate on or after the start date of the month
                  })
                  ->orWhere(function ($subQuery) use ($start, $end) {
                      // Additional logic for loans that may be paid out partially within the month.
                      $subQuery->where('loanApproveDate', '>=', $start) // loanApproveDate after or within the month
                               ->where('loanApproveDate', '<=', $end); // also within the month
                  });
              })
              ->get();

          // If no loans found, return false
          if ($loans->isEmpty()) return 0;

          $totalLoanAmount = $loans->sum('installmentAmount');
          $remainingPayment = $prl['loan'];

          // Single loan case
          if ($loans->count() == 1) {
              $loan = $loans->first();
              $loanPaymentAmount = min($remainingPayment, $loan->installmentAmount);

              // Create new loan payment entry
              $newPayment = new LoanPayment();
              $newPayment->employeeId = $prl['employeeId'];
              $newPayment->amount = $loanPaymentAmount;
              $newPayment->loanId = $loan->id;
              $newPayment->payrollId = $month . "-" . $sectorId;
              $newPayment->status = 'pending';
              $newPayment->date = now()->format('Y-m-d');
              $newPayment->save();

          } else {
              // Multiple loans case
              foreach ($loans as $loan) {
                  if ($remainingPayment <= 0) break;

                  // Calculate the allocated payment for this loan
                  $loanPaymentAmount = min(($loan->installmentAmount / $totalLoanAmount) * $remainingPayment, $loan->installmentAmount);

                  // Create new loan payment entry
                  $newPayment = new LoanPayment();
                  $newPayment->employeeId = $prl['employeeId'];
                  $newPayment->amount = $loanPaymentAmount;
                  $newPayment->loanId = $loan->id;
                  $newPayment->payrollId = $month . "-" . $sectorId;
                  $newPayment->status = 'pending';
                  $newPayment->date = now()->format('Y-m-d');
                  $newPayment->save();

                  // Decrease the remaining payment amount
                  $remainingPayment -= $loanPaymentAmount;
              }
          }

          return true; // Successfully processed payments
      } else {
          return 0; // No payment to process
      }
  }

  public function createLoanPaymentOrSkip($prl, $month, $sectorId)
  {
      $date = Carbon::parse($month);
      $start = $date->startOfMonth()->format('Y-m-d');
      $end = $date->endOfMonth()->format('Y-m-d');

      if ($prl['loan'] > 0) {
          // Retrieve all loans for the employee
          $loans = Loan::query()
              ->where('employeeId', $prl['employeeId'])
              ->whereIn('status', ['approved', 'ongoing'])
              ->whereIn('installmentType', [
                  'monthly installment - salary',
                  'Monthly Installment - Salary',
                  'fixed',
                  'Fixed'
              ])
              ->where(function ($query) use ($start, $end) {
                  $query->where(function ($subQuery) use ($start, $end) {
                      $subQuery->where('loanApproveDate', '<=', $end)
                               ->where('deadlineDate', '>=', $start);
                  })->orWhere(function ($subQuery) use ($start, $end) {
                      $subQuery->where('loanApproveDate', '>=', $start)
                               ->where('loanApproveDate', '<=', $end);
                  });
              })
              ->get();

          if ($loans->isEmpty()) return 0;

          $remainingPayment = $prl['loan']; // Total payment for the employee

          foreach ($loans as $loan) {
              if ($remainingPayment <= 0) break;

              // Determine payment amount for this loan
              $loanPaymentAmount = 0;
              if ($loan->status == 'ongoing') {
                  // Allocate based on the installment amount for ongoing loans
                  $loanPaymentAmount = min($remainingPayment, $loan->installmentAmount);
              } elseif ($loan->status == 'approved') {
                  // Allocate based on the total loan amount for approved loans
                  $loanPaymentAmount = min($remainingPayment, $loan->loanAmount);
              }

              // Insert into loan_payment table
              $newPayment = new LoanPayment();
              $newPayment->employeeId = $prl['employeeId'];
              $newPayment->amount = $loanPaymentAmount;
              $newPayment->loanId = $loan->id;
              $newPayment->payrollId = $month . "-" . $sectorId;
              $newPayment->status = 'pending';
              $newPayment->date = now()->format('Y-m-d');
              $newPayment->save();

              // Deduct the allocated payment from the remaining payment
              $remainingPayment -= $loanPaymentAmount;
          }

          return true; // Successfully processed all loans
      } else {
          return 0; // No payment to process
      }
  }


private function getEmployeesWithLoanOLD($employeeIds, $month)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Fetch loans where loanApproveDate is between start and end, and deadlineDate is not earlier than end
    $loans = Loan::query()
        ->whereIn('employeeId', $employeeIds)
        ->whereIn('status', ['approved', 'ongoing'])
        ->where(function ($query) {
            $query->whereIn('installmentType', ['monthly installment - salary', 'Monthly Installment - Salary', 'Fixed', 'fixed']);
        })
        ->where(function ($query) use ($start, $end) {
            $query->whereBetween('loanApproveDate', [$start, $end]) // loanApproveDate between start and end
                  ->orWhereBetween('deadlineDate', [$start, $end]); // deadlineDate between start and end
        })
        ->get();
    $loanPayments = LoanPayment::query()->whereIn('employeeId', $employeeIds)
        ->whereBetween('date', [$start, $end])->get();

    $empLoanPaymentMap = [];

    foreach ($loanPayments as $lp) {
        $empLoanPaymentMap[$lp->employeeId] = true;
    }

    $empLoanMap = [];

    foreach ($loans as $loan) {
        $empLoanMap[$loan->employeeId] = round($loan->installmentAmount);
    }

    return $empLoanMap;
}
private function getEmployeesWithLoan1_1_25($employeeIds, $month)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Fetch loans where the loan period overlaps with the specified month
    $loans = Loan::query()
        ->whereIn('employeeId', $employeeIds)
        ->whereIn('status', ['approved', 'ongoing'])
        ->where(function ($query) {
            $query->whereIn('installmentType', [
                'monthly installment - salary',
                'Monthly Installment - Salary',
                'Fixed',
                'fixed'
            ]);
        })
        ->where(function ($query) use ($start, $end) {
            $query->where('loanApproveDate', '<=', $end) // loanApproveDate before or within the month
                  ->where('deadlineDate', '>=', $start); // deadlineDate on or after the start date of the month
        })
        ->get();
        // dd( $loans);

    // Fetch loan payments for the specified month
    $loanPayments = LoanPayment::query()
        ->whereIn('employeeId', $employeeIds)
        ->whereBetween('date', [$start, $end])
        ->get();

    $empLoanPaymentMap = [];

    foreach ($loanPayments as $lp) {
        $empLoanPaymentMap[$lp->employeeId] = true;
    }

    $empLoanMap = [];

    foreach ($loans as $loan) {
        $empLoanMap[$loan->employeeId] = round($loan->installmentAmount);
    }
        // dd( $empLoanMap);

    return $empLoanMap;
}
private function getEmployeesWithLoan($employeeIds, $month)
{
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Fetch loans where the loan period overlaps with the specified month
    $loans = Loan::query()
        ->whereIn('employeeId', $employeeIds)
        ->whereIn('status', ['approved', 'ongoing'])
        ->where(function ($query) {
            $query->whereIn('installmentType', [
                'monthly installment - salary',
                'Monthly Installment - Salary',
                'Fixed',
                'fixed'
            ]);
        })
        ->where(function ($query) use ($start, $end) {
            $query->where('loanApproveDate', '<=', $end) // loanApproveDate before or within the month
                  ->where('deadlineDate', '>=', $start); // deadlineDate on or after the start date of the month
        })
        ->get();

    // Group loans by employeeId and calculate total installment amounts
    $empLoanMap = $loans->groupBy('employeeId')->mapWithKeys(function ($loans, $employeeId) {
        $totalInstallment = $loans->sum('installmentAmount');
        return [$employeeId => round($totalInstallment)];
    });
    // dd( $empLoanMap);

    return $empLoanMap;
}

  public function validateCreation($prl, &$errors)
  {
    // look for pending instance with employeeId
    $employeeId = $prl['employeeId'];
    $employeeName = $prl['employeeName'];

    $queryRes = LoanPayment::query()
      ->where('employeeId', $employeeId)
      ->where('status', 'pending')
      ->first();

    if ($queryRes) {
      $errors[] = $employeeName . " has a pending loan payment!";
    }
  }

  public function phpSucks($employeeId)
  {
    $prl = [];
    $prl['employeeId'] = $employeeId;

    $loan = Loan::query()
      ->where('employeeId', $prl['employeeId'])
      ->whereIn('installmentType', ['monthly installment - salary', 'Monthly Installment - Salary'])
      ->whereIn('status', ['approved', 'ongoing'])
      ->orderBy('loanAddDate', 'desc')
      ->first();

    return $loan;
  }
}
