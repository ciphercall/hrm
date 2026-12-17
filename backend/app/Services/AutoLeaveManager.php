<?php 

namespace App\Services;

use App\Models\EmployeeFacility;

class AutoLeaveManager {
  public function main() {
    $facilities = EmployeeFacility::with(['designations'])
      ->where('isFromFarm', 1)
      ->where('status', 'approved')
      ->get(); 

    foreach ($facilities as $fac) {
      $leaveCount = $fac->designation ? $fac->designation->leaveCount : 0; 

      $fac->tLeave += $leaveCount ? $leaveCount : 0; 
      $fac->save(); 
    }
  }
}

