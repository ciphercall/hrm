<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeFacilityLedgerResource extends JsonResource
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
            'employeeName' => $this->employee->first_name . ' ' . $this->employee->last_name,
            'employeeId' => $this->employeeId ?? 'null',
            'transferId' => $this->transferId ?? 'null',
            'transferDate' => $this->transferDate ?? 'null',
            'incrementId' => $this->incrementId ?? 'null',
            'incrementDate' => $this->incrementDate ?? 'null',
            'facilityDetails' => json_decode($this->facilityDetails),
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            // 'crBy' => $this->crBy ?? 'null',
            // 'appBy' => $this->appBy ?? 'null',
            'status' => $this->status ?? 'null',
        ];
    }
}