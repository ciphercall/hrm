<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeKpiResource extends JsonResource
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
            'sector' => new SectorResource($this->sector),
            'kpiPerson' => $this->kpiPerson,
            'selectMonth' => $this->selectMonth,
            'workExperienceOfficer' => json_decode($this->workExperienceOfficer), //json
            'workExperienceWorker' => json_decode($this->workExperienceWorker), //json
            'totalEmpXp' => $this->totalEmpXp,
            'totalWorkerXp' => $this->totalWorkerXp,
            'crBy' => $this->createdBy->name,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'note' => $this->note,
            'status' => $this->status,

        ];
    }
}