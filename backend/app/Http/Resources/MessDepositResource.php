<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class MessDepositResource extends JsonResource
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
            'messDepositId' => $this->messDepositId,
            'department' => new DepartmentResource($this->department),
            // 'employee' => new EmployeeResource($this->employee),
            'employee' => [
                'id' => $this->employee->id,
                'emp_id' => $this->employee->emp_id,
                'first_name' => $this->employee->first_name,
                'last_name' => $this->employee->last_name
              ],
            'sector' => new SectorResource($this->sector),
            'tType' => $this->tType,
            'dAmount' => $this->dAmount,
            'totalDepAmount' => $this->totalDepAmount,
            'tDate' => $this->tDate,
            'note' => $this->note,
            'status' => $this->status,
            'crBy' => $this->createdBy? $this->createdBy->name: null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,

        ];
    }
}