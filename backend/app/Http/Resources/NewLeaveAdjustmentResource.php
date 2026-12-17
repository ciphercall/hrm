<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewLeaveAdjustmentResource extends JsonResource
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
            'adjustmentDays' => (float) ($this->adjustmentDays ?? 0),
            'reason' => $this->reason,
            'adjustedBy' => $this->adjustedUser ? $this->adjustedUser->name : null,
            'crBy' => $this->createdBy ? $this->createdBy->name : null,
            'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
            'status' => $this->status,
        ];
    }
}