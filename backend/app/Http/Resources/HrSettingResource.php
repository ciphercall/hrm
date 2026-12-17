<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class HrSettingResource extends JsonResource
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
            'loanInt' => $this->loanInt,
            'pfInterest' => $this->pfInterest,
            'totalHoliday' => $this->totalHoliday,
            'workerOverTimeRate' => $this->workerOverTimeRate,
            'officerOverTimeRate' => $this->officerOverTimeRate,
            'guestMealRate' => $this->guestMealRate,
            'workerMealRate' => $this->workerMealRate,
            'hOfficeEmpMealRate' => $this->hOfficeEmpMealRate,
            'pfProfit' => $this->pfProfit,
            'goDate' => $this->goDate,
            'messDepositAmount' => $this->messDepositAmount,
            'probationPeriod' => $this->probationPeriod,
            'others' => $this->others,
            'crBy' => $this->createdBy->name,
            'note' => $this->note,
            'status' => $this->status,
        ];
     }
}
