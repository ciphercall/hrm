<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewLeaveTypeResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id'           => $this->id,
      'company' => [
        'id' => $this->company->id ?? null,
        'nameEn' => $this->company->nameEn ?? null,
      ],
      'code'         => $this->code,
      'leaveName'     => $this->leaveName,
      'isPaid'        => (bool)$this->isPaid,
      'resetYearly'   => (bool)$this->resetYearly,
      'allowNegative' => (bool)$this->allowNegative,
      'description'   => $this->description,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'status'        => $this->status,
      'created_at'    => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at'    => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}