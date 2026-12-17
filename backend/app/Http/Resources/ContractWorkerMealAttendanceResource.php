<?php

namespace App\Http\Resources;

use App\Models\ContractWorkerAttendanceMealDetails;
use Illuminate\Http\Resources\Json\JsonResource;

class ContractWorkerMealAttendanceResource extends JsonResource
{
  protected $loadDetails = false;

  public function __construct($resource, $loadDetails = false) {
    parent::__construct($resource);
    $this->loadDetails = $loadDetails;
  }
  /**
   * Transform the resource into an array.
   *
   * @param  \Illuminate\Http\Request  $request
   * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
   */
  public function toArray($request)
  {
    return [
      'id' => $this->id,
      'sector' => [
        'id' => $this->sector->id,
        'name' => $this->sector->name,
      ],
      'totalMeals' => $this->totalMeals,
      'totalPresent' => $this->totalPresent,
      'details' => $this->loadDetails ? new ContractWorkerAttendanceMealDetailsResource($this->whenLoaded('mealAttendanceDetails')) : null,
      'cwDate' => $this->cwDate,
      'workerType' => optional($this->mealAttendanceDetails->first())->workerType,
    //   'workerType' => $this->mealAttendanceDetails
    //   ->pluck('workerType')
    //   ->filter()
    //   ->unique()
    //   ->implode(', '),
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'paymentStatus' => $this->paymentStatus,
      'status' => $this->status,
    ];
  }
}