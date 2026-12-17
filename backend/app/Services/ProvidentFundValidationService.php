<?php 

namespace App\Services;
use App\Models\ProvidentFund;
use Carbon\Carbon;

class ProvidentFundValidationService {
  public function getDefaultDate() {
    $latestPf = ProvidentFund::query()->where('status', 'closed')->latest()->first(); 

    $lastMonth = $latestPf?->month ?? null; 
    $lastMonth = Carbon::parse($lastMonth)->addMonth()->format('Y-m'); 
    $lastPlus12 = Carbon::parse($lastMonth)->addMonths(11)->format('Y-m'); 

    return [
      'start' => $lastMonth,
      'end' => $lastPlus12
    ];
  }
}