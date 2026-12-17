<?php

namespace App\Http\Resources;

use App\Models\LeaveType;
use Illuminate\Http\Resources\Json\JsonResource;

class NewLeaveStockResource extends JsonResource
{
  public function toArray($request)
  {
    $typeId = $this->newLeaveTypeId;

    $leaveName = $this->newLeaveType?->leaveName;
    $code = $this->newLeaveType?->code;

    // Stocks often store legacy leave_types.id as newLeaveTypeId.
    if ((blank($leaveName) || blank($code)) && $typeId) {
      $legacy = LeaveType::query()->find($typeId);
      if ($legacy) {
        if (blank($leaveName)) {
          $leaveName = $legacy->lName;
        }
        if (blank($code)) {
          $code = $legacy->code;
        }
      }
    }

    return [
      'id' => $this->id,
      'newLeaveTypeId' => $typeId,
      'employee' => [
        'id' => $this->employee?->id,
        'emp_id' => $this->employee?->emp_id,
        'first_name' => $this->employee?->first_name,
        'last_name' => $this->employee?->last_name,
      ],
      'newLeaveYear' => [
        'id' => $this->newLeaveYear?->id,
        'year' => $this->newLeaveYear?->year,
      ],
      'newLeaveType' => [
        'id' => $typeId,
        'code' => $code,
        'leaveName' => $leaveName,
      ],
      'earned'   => (float)$this->earned,
      'used'     => (float)$this->used,
      'adjusted' => (float)$this->adjusted,
      'balance'  => (float)$this->balance,

      'lastUpdated' => $this->lastUpdated?->format('Y-m-d'),
      'created_at'  => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at'  => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}
