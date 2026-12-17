<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewEmployeeDocumentResource extends JsonResource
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
      'docType'     => $this->docType,
      'docNo'       => $this->docNo,
      'issueDate'   => $this->issueDate?->format('Y-m-d'),
      'expiryDate'  => $this->expiryDate?->format('Y-m-d'),
      'filePath'    => $this->filePath,
      'created_at'  => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at'  => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}