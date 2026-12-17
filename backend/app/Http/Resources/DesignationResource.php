<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class DesignationResource extends JsonResource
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
            'name' => $this->name,
            'leaveCount' => $this->leaveCount,
            'facilityType' => $this->facilityType,
            'description' => $this->description,
            // 'department' => new DepartmentResource($this->department),
            'department' => [
                'id' => $this->department->id,
                'name' => $this->department->name,
            ],
            'status' => $this->status,
        ];
    }
}