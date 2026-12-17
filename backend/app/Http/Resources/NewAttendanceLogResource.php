<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewAttendanceLogResource extends JsonResource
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
      'logTime'     => $this->logTime?->format('Y-m-d H:i:s'),
      'deviceId'    => $this->deviceId,
      'source'      => $this->source,
      'created_at'  => $this->created_at?->format('Y-m-d H:i:s'),
    ];
  }
}
