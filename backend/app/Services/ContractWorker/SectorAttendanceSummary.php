<?php

namespace App\Services\ContractWorker;

use App\Models\ContractWorkerMealAttendance;

class SectorAttendanceSummary
{
  public function getSummaryBySector($sectorId, $dateFrom, $dateTo)
  {
    // gather the attendance records with the details 
    $records = ContractWorkerMealAttendance::with(['mealAttendance'])
      ->where('status', 'approved')
      ->whereBetween('cwDate', [$dateFrom, $dateTo])
      ->orderBy('cwDate', 'ASC')
      ->get();

    // resList = [] 
    $resList = [];

    // iterate 
    foreach ($records as $record) {
      // for each record 
      foreach ($record->mealAttendance as $detail) {
        // for each details 
        // populate map
      }
    }
  }
}
