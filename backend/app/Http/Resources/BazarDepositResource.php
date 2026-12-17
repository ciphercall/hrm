<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class BazarDepositResource extends JsonResource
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
            'bazarDepositId'=> $this->bazarDepositId,
            'department' => new DepartmentResource($this->department),
            'sector' => new SectorResource($this->sector),
            'depType' => $this->depType,
            'dAmount' => $this->dAmount,
            'totalDAmount' => $this->totalDAmount,
            'depDate' => $this->depDate,
            'crBy' => $this->createdBy->name,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'note' => $this->note,
            'status' => $this->status,
        ];
    }
}
