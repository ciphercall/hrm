<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
class LoanPaymentResource extends JsonResource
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
           //'employee_name' => $this->employee->first_name.' '.$this->employee->last_name,
           // 'employee' => new EmployeeResource($this->employee),
            'employee' => $this->employee ? [
              'id' => $this->employee->id,
              'emp_id' => $this->employee->emp_id,
              'first_name' => $this->employee->first_name,
              'last_name' => $this->employee->last_name
            ] : null,
            'amount'=> $this->amount,
            'amountPaidSoFar'=> $this->amountPaidSoFar,
            'paymentMethod'=> $this->paymentMethod,
            'loan' => new LoanResource($this->loan),
            'status' => $this->status,
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'date' => $this->date,
        ];
    }
}