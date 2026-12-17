<?php

namespace App\Services\WorkerPayment;

use App\Models\ContractualPaymentLedger;

class SectorSummary
{
  public function getSummary($fromDate, $toDate, $sectorId)
  {
    $ledgers = ContractualPaymentLedger::with(['sectors' => function ($query) use ($sectorId) {
      $query->where('sectorId', $sectorId);
    }])
      ->where('workStartDate', '<=', $fromDate)
      ->orderBy('workEndDate', '>=', $toDate)
      ->orderBy('billingDate', 'ASC')
      ->get();

    return $ledgers;
  }
}
