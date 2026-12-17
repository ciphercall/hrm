<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ShiftResource extends JsonResource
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
            'shiftName' => $this->shiftName,
             'department' => new DepartmentResource($this->department),
            // 'sector' => new SectorResource($this->sector),
             'sector' => $this->sector ? [
                'id' => $this->sector->id,
                'name' => $this->sector->name,
            ]:null,
            'startTime' => $this->startTime,
            'endTime' => $this->endTime,
        ];
    }
}

