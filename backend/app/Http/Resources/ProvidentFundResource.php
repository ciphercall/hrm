<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ProvidentFundResource extends JsonResource
{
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
      'openingBalance' => $this->openingBalance,
      'openingBalanceInterest' => $this->openingBalanceInterest,
      'month' => $this->month,
      'addDate' => $this->addDate,
      'wdrDate' => $this->wdrDate,
      'monthlyPfAmount' => $this->monthlyPfAmount,
      'monthlyPfInterest' => $this->monthlyPfInterest,
      'pfAmountTotal' => $this->pfAmountTotal,
      'pfInterestTotal' => $this->pfInterestTotal,
      'closingBalance' => $this->closingBalance,
      'closingBalanceProfit' => $this->closingBalanceProfit,
      'closingBalanceWithProfit' => $this->closingBalanceWithProfit,
      'status' => $this->status,
      'employee' => [
        'id' => $this->employee ? $this->employee->id : null,
        'emp_id' => $this->employee ? $this->employee->emp_id : null,
        'first_name' => $this->employee ? $this->employee->first_name : null,
        'last_name' => $this->employee ? $this->employee->last_name : null,
      ],
      'crBy' => $this->createdBy ? [
        'name' => $this->createdBy->name,
      ] : null,
    'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
     //'crBy' => new UserResource($this->createdBy),
     //'appBy' => new UserResource($this->approvedBy),

    ];
  }
}