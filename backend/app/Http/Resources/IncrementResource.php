<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class IncrementResource extends JsonResource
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
            'employee' => new EmployeeResource($this->employee),
            'currDeg' => $this->currDeg,
            'designation' => new DesignationResource($this->designation),
            'company' => new CompanyResource($this->company),
            'sector' => new SectorResource($this->sector),
            'incTitle' => $this->incTitle,
            'incDate' => $this->incDate,
            'incNote' => $this->incNote,
            'currSalary' => $this->currSalary,
            'serviceBill' => $this->serviceBill,
            'jDate' => $this->jDate,
            'incAmount' => $this->incAmount,
            'totalSalary' => $this->totalSalary,
            'crBy' => $this->createdBy->name,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,

        ];
      }
}
