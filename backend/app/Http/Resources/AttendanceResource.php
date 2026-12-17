<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceResource extends JsonResource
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
            'sector' => new SectorResource($this->sector),
            'shift' => new ShiftResource($this->shift),
            'holidayCount' => $this->holidayCount,
            'presentCount' => $this->presentCount,
            'absentCount' => $this->absentCount,
            'leaveCount' => $this->leaveCount,
            'date' => $this->date,
            'status' => $this->status,
            'attendance' => json_decode($this->attendance),
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
        ];
    }
}
