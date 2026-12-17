<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class BonusResource extends JsonResource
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
            'employee' => $this->whenLoaded('employee', function () {
                return [
                    'id' => $this->employee->id,
                    'emp_id' => $this->employee->emp_id,
                    'first_name' => $this->employee->first_name,
                    'last_name' => $this->employee->last_name,
                    'emp_status' => $this->employee->status,
                ];
            }),
            'jDate' => optional($this->employee->employeeFacility)->jDate,
            'sector' => $this->whenLoaded('sector', function () {
                return [
                    'id' => $this->sector->id,
                    'name' => $this->sector->name,
                ];
            }),
            'gross_salary' => $this->gross_salary,
            'basic_salary' => $this->basic_salary,
            'bonus_date' => $this->bonus_date,
            'bonus_name' => $this->bonus_name,
            'bonus_type' => $this->bonus_type,
            'bonus_category' => $this->bonus_category,
            'amount' => $this->amount,
            'crby' => $this->createdBy ? $this->createdBy->name : null,
            'appby' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,
                  'employeeFacility' => $this->whenLoaded('employeeFacility', function () {
                return [
                    'id' => $this->employeeFacility->id,
                    'paymentMethod' => $this->employeeFacility->paymentMethod,
                ];
            }),
        ];
    }
}