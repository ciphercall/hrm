<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewLeaveYearResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id' => $this->id,
      'company' => [
        'id' => $this->company->id ?? null,
        'nameEn' => $this->company->nameEn ?? null,
      ],
      'year' => (int)$this->year,
      'startDate' => $this->startDate?->format('Y-m-d'),
      'endDate'   => $this->endDate?->format('Y-m-d'),
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'status' => $this->status, // open/closed
      'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}
