<?php

namespace App\Services;

use App\Models\EmployeeFacility;
use Carbon\Carbon;
use Exception;

class LeaveService {
  public function beforeLeaveCreate($employeeId, $start, $end) {
    $duration = Carbon::parse($start)->diffInDays($end) + 1; 

    $fac = EmployeeFacility::query() 
      ->where('employeeId', $employeeId) 
      ->where('status', 'approved') 
      ->first(); 

    $remainingLeave = $fac->tLeave - $duration; 
    
    $msg =  'This employee will have ' . $remainingLeave . ' days of leave if this leave is approved!'; 
    $warn = $remainingLeave < 0; 

    return [
      'msg' => $msg, 
      'warn' => $warn
    ]; 
  }

  public function stopWhenWarn($warn, $msg, $override) {
    if($warn && !$override) {
      throw new Exception($msg); 
    }

    $validOverride = $this->validateOverride();

    if(!$validOverride) {
      throw new Exception('You do not have override permission!'); 
    }
  }

  private function validateOverride() {
    $id = auth()->id(); 
    return true; 

    // if admin or super admin then return true; 

    // Get roles with permissions, pluck permissions name     
    // if array contains 'leave.override' return true, else false 
  }
}

