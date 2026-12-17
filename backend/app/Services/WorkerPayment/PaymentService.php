<?php
namespace App\Services\WorkerPayment;

use App\Models\ContractualWorker;
use Illuminate\Support\Facades\Log;

class PaymentService {
  public function execute($dateFrom, $dateTo, $sectorIds = [], $workerType = '') {
    $attSvc = new \App\Services\WorkerPayment\AttendanceService();
    $aggAttendances = $attSvc->aggregateAttendance($dateFrom, $dateTo, $sectorIds, $workerType);

    $aggPayment = $this->aggregatePayment($aggAttendances);
    return $aggPayment;
  }

  private function aggregatePayment(&$aggAttendances) {
    foreach($aggAttendances as &$record) {
      $worker = ContractualWorker::find($record['workerId']);

      if (!$worker) {
        Log::warning('Worker not found for ID: ' . $record['workerId']);
        continue;
      }

      $totalPayment = $worker->paymentAmount * $record['totalPresent'];
      $mealCost = $record['totalMeals'] * 35;
      $netPayable = $totalPayment - $mealCost;

      $record['totalPayment'] = $totalPayment;
      $record['othersPayable'] = 0;
      $record['othersReceivable'] = 0;
      $record['mealCost'] = $mealCost;
      $record['netPayable'] = $netPayable;
      $record['adjustedPayable'] = $netPayable;
      $record['worker'] = "(" . $worker->conWorkerId . ") " . $worker->name . " " . $worker->mobile;
      $record['workerType'] = $worker->workerType;
    }

    return $aggAttendances;
  }
}