<?php
namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ContractWorkerAttendanceMealDetailsResource extends JsonResource
{
  /**
   * Transform the resource into an array.
   *
   * @param  \Illuminate\Http\Request  $request
   * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
   */
  public function toArray($request)
  {
    return $this->resource->map(function ($item) {
      return [
        'id' => $item->id,
        'contractualWorker' => $item->contractualWorker ? [
          'id' => $item->contractualWorker->id,
          'name' => $item->contractualWorker->name,
          'mobile' => $item->contractualWorker->mobile,
          'conWorkerId' => $item->contractualWorker->conWorkerId,
        ] : null, // Handle null values for contractualWorker
        'mealAttendance' => $item->mealAttendance ? [
          'id' => $item->mealAttendance->id,
        ] : null, // Handle null values for mealAttendance
        'breakfast' => $item->breakfast,
        'lunch' => $item->lunch,
        'dinner' => $item->dinner,
        'workerType' => $item->workerType,
        'workAttendance' => $item->workAttendance,
        'cwDate' => $item->cwDate,
      ];
    })->all();
  }
}
