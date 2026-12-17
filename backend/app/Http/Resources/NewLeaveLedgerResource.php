<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewLeaveLedgerResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id' => $this->id,
      'employee' => [
        'id' => $this->employee->id ?? null,
        'emp_id' => $this->employee->emp_id ?? null,
        'first_name' => $this->employee->first_name ?? null,
        'last_name' => $this->employee->last_name ?? null,
      ],
      'newLeaveYear' => [
        'id' => $this->newLeaveYear->id ?? null,
        'year' => $this->newLeaveYear->year ?? null,
      ],
      'newLeaveType' => [
        'id' => $this->newLeaveType->id ?? null,
        'code' => $this->newLeaveType->code ?? null,
        'leaveName' => $this->newLeaveType->leaveName ?? null,
      ],
      'trxDate' => $this->trxDate?->format('Y-m-d'),
      'trxType' => $this->trxType,
      'days'    => (float)$this->days,

      'refTable' => $this->refTable,
      'refId'    => $this->refId,
      'note'     => $this->note,

      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}