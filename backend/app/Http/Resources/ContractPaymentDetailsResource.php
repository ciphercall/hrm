<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ContractPaymentDetailsResource extends JsonResource
{
  /**
   * Transform the resource into an array.
   *
   * @param  \Illuminate\Http\Request  $request
   * @return array
   */
  public function toArray($request)
  {
    return $this->resource->map(function ($item) {
      return [
        'id' => $item->id,
        'worker' => $item->worker,
        'workingDays' => $item->workingDays,
        'amount' => $item->amount,
        'mealAmount' => $item->mealAmount,
        'othersPayable' => $item->othersPayable,
        'othersReceivable' => $item->othersReceivable,
        'netPayable' => $item->netPayable
      ];
    })->all();
  }
}
