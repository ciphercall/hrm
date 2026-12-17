<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class PunishmentResource extends JsonResource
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
            'employee' => [
              'id' => $this->employee->id,
              'emp_id' => $this->employee->emp_id,
              'first_name' => $this->employee->first_name,
              'last_name' => $this->employee->last_name
            ],
            'punishmentType' => $this->punishmentType,
            'punishmentAmount' => $this->punishmentAmount,
            'date' => $this->date,
            'offense' => $this->offense,
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,
          ];
    }
}
