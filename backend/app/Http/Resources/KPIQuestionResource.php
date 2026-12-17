<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class KPIQuestionResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'question' => $this->question,
            'forWorker' => $this->forWorker,
            'forOfficer' => $this->forOfficer,
            'forSupervisor' => $this->forSupervisor,
            'performanceForWorker' => $this->performanceForWorker,
            'performanceForOfficer' => $this->performanceForOfficer,
            'performanceForSupervisor' => $this->performanceForSupervisor,
            'departmentId' => [
                'id' => $this->departmentId->id ?? null,
                'name' => $this->departmentId->name ?? null,
              ],
            'perQueMark' => $this->perQueMark,
            'kpiOrPerformanceQue' => $this->kpiOrPerformanceQue,

        ];
    }
}