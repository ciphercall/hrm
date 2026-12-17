<?php

namespace App\Services;

use App\Models\Bazar;
use App\Models\BazarDeposit;
use App\Models\ContractualPaymentLedger;
use App\Models\LoanPayment;
use App\Models\MessDeposit;

class AdjustBackdateEntries
{
  public function generateQuery($dateFrom, $dateTo, $colName, $model)
  {
    // model is Bazar, BazarDeposit, MessDeposit, LoanPayment, WorkerPayment
    switch ($model) {
      case 'Bazar':
        return Bazar::query()->whereBetween($colName, [$dateFrom, $dateTo]);

      case 'BazarDeposit':
        return BazarDeposit::query()->whereBetween($colName, [$dateFrom, $dateTo]);

      case 'MessDeposit':
        return MessDeposit::query()->whereBetween($colName, [$dateFrom, $dateTo]);

      case 'LoanPayment':
        return LoanPayment::query()->whereBetween($colName, [$dateFrom, $dateTo]);

      case 'WorkerPayment':
        return ContractualPaymentLedger::query()->whereBetween($colName, [$dateFrom, $dateTo]);

      default:
        return null;
    }
  }

  public function adjust($arr = [], $currColName, $totalValColName, $initialBalance = 0)
  {
    $acc = $initialBalance;

    foreach ($arr as $item) {
      $acc += $item->$currColName;
      $item->$totalValColName = $acc;
      $item->save();
    }
  }
}
