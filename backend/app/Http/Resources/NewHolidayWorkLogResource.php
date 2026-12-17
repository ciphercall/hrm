<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewHolidayWorkLogResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id'         => $this->id,
      'employee' => [
        'id' => $this->employee->id ?? null,
        'emp_id' => $this->employee->emp_id ?? null,
        'first_name' => $this->employee->first_name ?? null,
        'last_name' => $this->employee->last_name ?? null,
      ],
      'holiday' => [
        'id' => $this->holiday->id ?? null,
        'holidayName' => $this->holiday->holidayName ?? null,
      ],
      'workDate'    => $this->workDate?->format('Y-m-d'),
      'hours'       => $this->hours !== null ? (float)$this->hours : null,
      'note'        => $this->note,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'status'      => $this->status,
      'approved_at' => $this->approved_at?->format('Y-m-d H:i:s'),
      'created_at'  => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at'  => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}