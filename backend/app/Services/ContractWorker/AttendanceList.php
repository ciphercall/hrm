<?php

namespace App\Services\ContractWorker;

use App\Models\ContractualWorker;
use App\Models\ContractWorkerAttendanceMealDetails;

class AttendanceList
{
  public function getList($date, $name = '', $mobile = '', $workerType = '')
  {
    // Get all the active workers
    $query = ContractualWorker::query()
      ->where('status', 'active');

    if($name) {
      $query = $query->where('name', 'LIKE', '%'. $name . '%');
    }

    if($mobile) {
      $query = $query->where('mobile', $mobile);
    }

    if($workerType) {
      $query = $query->where('workerType', $workerType);
    }

    // dd($query->toSql(), $query->getBindings());

    $workers = $query->get();

    $resList = [];

    foreach($workers as $worker) {
      $isPresent = $this->isPresent($worker->id, $date);

      $resList[] = [
        'id' => $worker->id,
        'name' => $worker->name,
        'mobile' => $worker->mobile,
        'conWorkerId' => $worker->conWorkerId,
        'workerType' => $worker->workerType,
        'address' => $worker->address,
        'status' => $worker->status,
        'isPresent' => $isPresent
      ];
    }

    return $resList;
  }

//   public function isPresent000($workerId, $date) {
//     $record = ContractWorkerAttendanceMealDetails::query()
//       ->where('conWorkerId', $workerId)
//       ->where('cwDate', $date)
//       ->first();

//     return in_array($record?->workAttendance, [0.5, 1.0, 1.5, 2.0]);
// }


public function isPresent($workerId, $date)
{
    return ContractWorkerAttendanceMealDetails::query()
        ->where('conWorkerId', $workerId)
        ->whereDate('cwDate', $date)
        ->exists();
}

}
