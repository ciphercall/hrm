<?php

namespace App\Services\Payroll;

use App\Models\EmployeeFacility;
use App\Models\Payroll;
use App\Models\ProvidentFund;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ProvidentFundService
{
  public function apply($fac, $salaryMonth)
  {
    $isEligible = $this->isEligible($fac,  $salaryMonth);

    if (strtolower($fac->pf) == 'yes' && $isEligible) {
      return round($fac->basics * .10);
    } else {
      return 0;
    }
  }

  private function isEligible($fac, $salaryMonth)
  {
    $jDate = Carbon::parse($fac->jDate);

    $nextMonth = $jDate->copy();
    $fromMonth = $nextMonth->endOfMonth();

    $targetDate = Carbon::createFromFormat('Y-m', $salaryMonth)->endOfMonth()->addDays(1);

    $diff = $targetDate->diffInMonths($fromMonth);

    return $diff > 6;
  }

  public function createOrSkip($prl, $month, $sectorId)
  {
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Check if exists using start, end, prl.employeeId
    $exists = ProvidentFund::where('employeeId', $prl['employeeId'])
      ->where('month', $month)
      ->exists();

    if (!$exists && $prl['providentFund'] > 0) {
      // If the record does not exist, create a new one
      $newPF = $this->addPrl($month, $prl, $sectorId);
      return 1;
    } else {
      return 0;
    }
  }

  protected function addPrl($month, $prl, $sectorId)
  {
    $monthNumber = Carbon::parse($month)->month;
    $now  = now()->format('Y-m-d');

    $payrollId = $month . "-" . $sectorId;

    // $oldPf = Payroll::query()
    //   ->where('employeeId', $prl['employeeId'])
    //   ->latest()
    //   ->first();

    $oldPf = DB::table('provident_funds as t1')
    ->select('t1.openingBalance', 't1.openingBalanceInterest', 't1.closingBalance', 't1.closingBalanceProfit')
    ->join(DB::raw('(
        SELECT MIN(id) as id
        FROM provident_funds
        WHERE employeeId = ?
        GROUP BY YEAR(created_at)
    ) as t2'), 't1.id', '=', 't2.id')
    ->orderBy(DB::raw('YEAR(t1.created_at)'), 'asc')
    ->setBindings([$prl['employeeId']])
    ->first();  // Use `first()` to get a single record



    $INTEREST_RATE = 6;
    $monthlyAmount = round($prl['basics'] * .10);
    $profit = $this->profiFtunction($monthlyAmount, $INTEREST_RATE, $month);
    $opening = $this->getOpeningBalance($oldPf);
    $newOpBalance = $opening;

    $newPF = new ProvidentFund();
    $newPF->employeeId = $prl['employeeId'];
    $newPF->addDate = $now;
    $newPF->month = $month;
    $newPF->openingBalance = $newOpBalance;
    $newPF->openingBalanceInterest = 0;
    $newPF->crBy = auth()->id();
    $newPF->payrollId = $payrollId;
    $newPF->monthlyPfAmount = $monthlyAmount;
    $newPF->monthlyPfInterest = $profit;
    $newPF->pfAmountTotal = isset($oldPf->id) ? $oldPf->pfAmountTotal + $monthlyAmount : $monthlyAmount;
    $newPF->pfInterestTotal = isset($oldPf->id) ? $oldPf->pfInterestTotal + $profit : $profit;
    $newPF->save();

    return $newPF;
  }

  protected function profiFtunction($monthlyAmount, $interestRate, $month)
  {
    $monthNumber = Carbon::parse($month)->month;

    $profit = $monthlyAmount * (($interestRate / 100) / 12) * (12 - $monthNumber);

    return round($profit, 2);
  }

  protected function getOpeningBalance($oldPf)
  {
    // throw new \Exception('Here');
    if (!$oldPf) return 0;

    $cb = $oldPf?->closingBalance;
    $ob = $oldPf?->openingBalance;
    $newOpBalance = $cb ?? $ob;

    // dd($cb);

    return doubleval($newOpBalance);

  }

  protected function close($records, $fromMonth, $toMonth)
  {
    $from = Carbon::parse($fromMonth);
    $to = Carbon::parse($toMonth);

    $openingBalance = 0;
    $openingBalanceInterest = 0;
    $monthlyProfitSum = 0;
    $cycleTotal = 0;

    // iterate over the array
    foreach ($records as $index => $record) {
      $currMonth = Carbon::parse($record->month);
      $from = Carbon::parse($fromMonth);
      $to = Carbon::parse($toMonth);
      $isInRange = $currMonth->isBetween($from, $to);

      if ($isInRange) {
        if ($index == 0) {
          $openingBalance = $record->openingBalance;
        }

        $monthlyProfitSum += $record->monthlyPfInterest;
        $cycleTotal += $record->monthlyPfAmount;
      }
    }

    $closingBalance = $openingBalance + $openingBalanceInterest + $monthlyProfitSum + $cycleTotal;
    return $closingBalance;
  }

  public function closeProvidentFund($interestRate, $fromMonth, $toMonth)
  {
    $employeeIds = ProvidentFund::query()
    ->where('status', 'approved')
    ->pluck('employeeId')
    ->unique()
    ->values(); // Reset the keys in the collection

    foreach ($employeeIds as $employeeId) {
      // query the provident funds
      $latestClosed = ProvidentFund::query()
        ->where('status', 'closed')
        ->where('employeeId', $employeeId)
        ->orderby('month', 'ASC')
        ->latest()
        ->first();

      // get latest closed entry of provident fund
      $providentFunds= ProvidentFund::query()
        ->where('employeeId', $employeeId)
        ->where('status', 'approved')
        ->get();

      // Init here for broader scoping
      $openingBalance = 0;
      $obInterest = 0;
      $monthlyTotal = $latestClosed ? $latestClosed?->monthlyPfAmount : 0;
      $monthlyInterestSum = $latestClosed ? $latestClosed?->pfInterestTotal : 0;
      $closingBalance = 0;
      dd($monthlyInterestSum);

      foreach ($providentFunds as $index => $providentFund) {
        if($index == 0) {
          // get ob and obInt here
          $openingBalance = $providentFund->openingBalance;
          $obInterest = ($interestRate / 100) * $openingBalance;
        }

        // when month of providentFund falls within the given range
        $currMonth = Carbon::parse($providentFund->month);
        $from = Carbon::parse($fromMonth);
        $to = Carbon::parse($toMonth);
        $isInRange = $currMonth->isBetween($from, $to);

        // re-calculate monthly amount
        $monthlyInterest = $this->profiFtunction($providentFund->monthlyPfAmount, $interestRate, $providentFund->month);
        // Cumulative operations, unconditional
        $monthlyTotal += $providentFund->monthlyPfAmount;
        $monthlyInterestSum += $monthlyInterest;

        // Unconditional db update operations
        $providentFund->monthlyPfInterest = $monthlyInterest;
        $providentFund->pfAmountTotal = $monthlyTotal;
        $providentFund->pfInterestTotal = $monthlyInterestSum;

        if ($isInRange) {
          $providentFund->openingBalanceInterest = $obInterest;
          // when in cycle
          if ($currMonth->eq($to)) {
            // when end of cycle
            $closingBalance = $this->close($providentFunds, $from, $to);
            $providentFund->closingBalance = $closingBalance;

            // set the ob to the new closingBalance
            $openingBalance = $closingBalance;
          }

          $providentFund->status = 'closed';
          $providentFund->save();
        } else {
          // when not in the pf cycle
          $providentFund->openingBalance = $openingBalance;
          $providentFund->save();
        }
      }
    }
  }

  protected function updateOBI($records, $openingBalanceInterest, $from, $to) {
    $from = Carbon::parse($from);
    $to = Carbon::parse($to);


    foreach($records as $record) {
      $currMonth = Carbon::parse($record->month);
      $isInRange = $currMonth->isBetween($from, $to);

      if ($isInRange) {
        $record->openingBalanceInterest = $openingBalanceInterest;
      }
    }
  }

  public function validateCreation($prl, &$errors)
  {
    $res = [];

    // look for pending instance with employeeId
    $employeeId = $prl['employeeId'];
    $employeeName = $prl['employeeName'];

    $queryRes = ProvidentFund::query()
      ->where('employeeId', $employeeId)
      ->where('status', 'pending')
      ->first();

    if ($queryRes) {
      $errors[] = $employeeName . " has a pending provident fund!";
    }

    return $res;
  }
}
