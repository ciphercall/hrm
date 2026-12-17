<?php

namespace App\Services\Payroll;

use App\Models\MessDeposit;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class MessDepositService
{
  public function calculateDepositsOLD($facilities = [],$month)
  {
    $messDepositMap = [];

    foreach ($facilities as $fac) {
      if (strtolower($fac->mess)  == 'yes' & $fac->jDate) {
        $deposit = MessDeposit::query()
          ->where('status', 'approved')
          ->where('employeeId', $fac->employeeId)
          ->latest('updated_at')
          ->first();

        $target = 2400;
        $amountToTake = 200;
        $distanceToTarget = $deposit ? $target - $deposit->totalDepAmount : $target;

        if ($distanceToTarget <= $amountToTake) {
          $messDepositMap[$fac->employeeId] = $distanceToTarget;
        } else {
          $messDepositMap[$fac->employeeId] = $amountToTake;
        }
      } else {
        $messDepositMap[$fac->employeeId] = 0;
      }
    }

    return $messDepositMap;
  }
  public function calculateDeposits($facilities = [], $month)
  {
      $messDepositMap = [];

      // Parse the month to get the year and month in datetime format
      $targetMonth = Carbon::parse($month)->startOfMonth();

      foreach ($facilities as $fac) {
          if (strtolower($fac->mess) == 'yes' && $fac->jDate) {
              $joiningDate = Carbon::parse($fac->jDate);
              $monthsDiff = $joiningDate->diffInMonths($targetMonth);

              // Check if the employee has completed at least 6 months
              if ($monthsDiff >= 6) {
                  $deposit = MessDeposit::query()
                      ->where('status', 'approved')
                      ->where('employeeId', $fac->employeeId)
                      ->latest('updated_at')
                      ->first();

                  $target = 2400;
                  $amountToTake = 200;
                  $distanceToTarget = $deposit ? $target - $deposit->totalDepAmount : $target;

                  if ($distanceToTarget <= $amountToTake) {
                      $messDepositMap[$fac->employeeId] = $distanceToTarget;
                  } else {
                      $messDepositMap[$fac->employeeId] = $amountToTake;
                  }
              } else {
                  $messDepositMap[$fac->employeeId] = 0;
              }
          } else {
              $messDepositMap[$fac->employeeId] = 0;
          }
      }

      return $messDepositMap;
  }

  public function createOrSkip($prl, $month, $sectorId)
  {
    $date = Carbon::parse($month);
    $start = $date->startOfMonth()->format('Y-m-d');
    $end = $date->endOfMonth()->format('Y-m-d');

    // Check if exists using start, end, prl.employeeId, model is MessDeposit
    $exists = MessDeposit::where('employeeId', $prl['employeeId'])
      ->whereBetween('tDate', [$start, $end])
      ->exists();

    if (!$exists && $prl['messDeposit'] > 0) {
      $lastMessDeposit = DB::table('mess_deposits')->latest('id')->first();
      $nextId = $lastMessDeposit ? $lastMessDeposit->id + 1 : 1;
      $payrollId = $month."-".$sectorId;

      $newMessDeposit = MessDeposit::create([
        'employeeId' => $prl['employeeId'],
        'date' => $end,
        'messDepositId' => 'mdp-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
        'departmentId' => 6,
        'sectorId' => $sectorId,
        'payrollId' => $payrollId,
        'tType' => 'deposit',
        'dAmount' => $prl['messDeposit'],
        'tDate' => $end,
        'crBy' => auth()->id(),
        'note' => 'Automatically stored',
        'status' => 'pending',
      ]);

      return 1;
    } else {
      return 0;
    }
  }

  public function validateCreation($prl, &$errors) {
    // look for pending instance with employeeId
    $employeeId = $prl['employeeId'];
    $employeeName = $prl['employeeName'];

    $queryRes = MessDeposit::query()
      ->where('employeeId', $employeeId)
      ->where('status', 'pending')
      ->first();

    if($queryRes) {
      $errors[] = $employeeName . " has a pending mess deposit!";
    }
  }
}
