<?php 

namespace App\Services;

use App\Models\EmployeeFacility;

class LeaveIncrementService {
  public function incrementLeave($desLcMap = []) {
    // desLcMap { designationId: leaveCount }

    $validDesignationIds = []; 

    foreach($desLcMap as $designationId => $leaveCount) {
      $validDesignationIds[] = $designationId; 
    }
    
    $facilities = EmployeeFacility::query()
      ->where('isFromFarm', '!=', '0')
      ->whereIn('designationId', $validDesignationIds)
      ->where('status', 'approved')
      ->get(); 

    // dd($facilities->pluck('id')->toArray()); 

    foreach($facilities as $fac) {
      $designationId = $fac->designationId; 
      $fac->tLeave += $desLcMap[$designationId]; 
      $fac->save(); 
    }

    return 'Success'; 
  }
}
