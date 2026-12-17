<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class HolidayResource extends JsonResource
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
            'holidayName' => $this->holidayName,
            'holidayType' => $this->holidayType,
            'department' => new DepartmentResource($this->department),
            'startDate' => $this->startDate,
            'endDate' => $this->endDate,
            'description' => $this->description,
            'status' => $this->status,
        ];
    }
}