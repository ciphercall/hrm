<?php 

namespace App\Services;

use App\Models\Meal;
use Carbon\Carbon;

class MealValidationService {
  public function validatePreviousDate($sectorId, $mealDate) {
    // when a sector has no records 
    $lastRecord = Meal::query() 
      ->where('sectorId', $sectorId) 
      ->where('status', 'approved') 
      ->latest()
      ->first(); 

    // allow 
    if(!$lastRecord) return true; 

    // when a sector has at least one record 

    // mealDate is only valid when mealDate == lastRecord.date + 1 day 
    $lastRecordDate = Carbon::parse($lastRecord?->mDate); 

    return $lastRecordDate->addDays(1)->format('Y-m-d') == Carbon::parse($mealDate)->format('Y-m-d'); 
  }

  public function defaultMealDate($sectorId) {
    $lastRecord = Meal::query()
      ->where('sectorId', $sectorId)
      ->where('status', 'approved')
      ->latest()
      ->first(); 

    if(!$lastRecord) {
      return now()->format('Y-m-d'); 
    }

    $res = Carbon::parse($lastRecord->mDate)->addDay()->format('Y-m-d'); 
    return $res;
  }
}