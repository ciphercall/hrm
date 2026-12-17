<?php

namespace App\Services\Payroll;

use App\Models\Payroll;
use App\Models\Sector;
use DateTime;
use Illuminate\Support\Facades\DB;

class PayrollWriteService
{
  public function updatePayrolls($payrolls)
  {
    foreach ($payrolls as $payroll) {
      // Convert ISO 8601 datetime to MySQL-accepted format
      $createdAt = new DateTime($payroll['created_at']);
      $payroll['created_at'] = $createdAt->format('Y-m-d H:i:s');

      // Do the same for updated_at if necessary
      $updatedAt = new DateTime($payroll['updated_at']);
      $payroll['updated_at'] = $updatedAt->format('Y-m-d H:i:s');

      Payroll::where('id', $payroll['id'])->update($payroll);
    }

    return [
      'message' => 'Payrolls updated!'
    ];
  }


  public function updatePayrollStatus($payrollIds, $status)
  {
    Payroll::whereIn('id', $payrollIds)->update(['status' => $status]);

    return [
      'message' => 'Payroll status updated!'
    ];
  }
}
