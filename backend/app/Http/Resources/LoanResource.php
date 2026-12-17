<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class LoanResource extends JsonResource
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
            'loanId'=> $this->loanId,
            // 'employee' => new EmployeeResource($this->employee),
            'employee' => [
                'id' => $this->employee->id,
                'emp_id' => $this->employee->emp_id,
                'first_name' => $this->employee->first_name,
                'last_name' => $this->employee->last_name
              ],
            'loanAddDate' => $this->loanAddDate,
            'loanApproveDate' => $this->loanApproveDate,
            'loanType' => $this->loanType,
            'amount' => $this->amount,
            'interestPercentage' => $this->interestPercentage,
            'installmentCount' => $this->installmentCount,
            'deadlineDate' => $this->deadlineDate,
            'installmentAmount' => $this->installmentAmount,
            'installmentType' => $this->installmentType,
            'note' => $this->note,
            'crBy' => $this->createdBy->name,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,

        ];
    }
}