<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewAttendanceDetailResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id'              => $this->id,
      'info' => [
        'id' => $this->info->id ?? null,
        'attDate' => $this->info->attDate ?? null,
    ],
      'sector' => [
        'id' => $this->sector->id ?? null,
        'name' => $this->sector->name ?? null,
      ],

      'employee' => [
        'id' => $this->employee->id ?? null,
        'emp_id' => $this->employee->emp_id ?? null,
        'first_name' => $this->employee->first_name ?? null,
        'last_name' => $this->employee->last_name ?? null,
      ],


      'newLeaveType' => [
        'id' => $this->newLeaveType->id ?? null,
        'code' => $this->newLeaveType->code ?? null,
        'leaveName' => $this->newLeaveType->leaveName ?? null,
      ],

      'inTime'           => $this->inTime?->format('Y-m-d H:i:s'),
      'outTime'          => $this->outTime?->format('Y-m-d H:i:s'),
      'overTime'         => $this->overTime?->format('Y-m-d H:i:s'),
      'attendanceType'   => $this->attendanceType,
      'meditation'       => $this->meditation,
    ];
  }
}