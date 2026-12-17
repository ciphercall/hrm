<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Models\User;

class AssessmentResultResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'date' => $this->date,
            'assesedBy' =>$this->assesedBy ?  User::find($this->assesedBy)->name : null,
            // 'assesedBy' => $this->createdBy->name,
            'sector' => new SectorResource($this->sector),
            'department' => [
                'id' => $this->department->id ?? null,
                'name' => $this->department->name ?? null,
              ],
            'assesment' => new KPIAssesmentResource($this->assesment),
            'weeklyOrMonthly' => $this->weeklyOrMonthly,
            'details' => json_decode($this->details),
            'status' => $this->status
        ];
    }
}
