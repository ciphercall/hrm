<?php
namespace App\Services\ContractWorker;

use App\Models\ContractualPaymentLedger;
use App\Models\Sector;

class PaymentValidationService
{
  public function validateCreation($dateFrom, $dateTo, $sectorIds, $workerType = '')
  {
    $messages = [];

    $sectors = Sector::query()->whereIn('id', $sectorIds)->get();

    foreach ($sectors as $sector) {
      $sectorId = $sector->id;
      $sectorName = $sector->name;

      $ledger = ContractualPaymentLedger::with(['sectors'])
        ->where('workStartDate', $dateFrom)
        ->where('workerType', $workerType)
        ->whereHas('sectors', function ($query) use ($sectorId) {
          $query->where('sectorId', $sectorId);
        })
        ->first();

      if ($ledger) {
        $workEndDate = $ledger->workEndDate;

        $messages[] = [
          'dateFrom' => $dateFrom,
          'dateTo' => $workEndDate,
          'sectorId' => $sectorId,
          'sectorName' => $sectorName,
          'workerType' => $workerType,
        ];
      }
    }

    return $messages;
  }
}
