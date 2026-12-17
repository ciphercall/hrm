<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewLeavePolicyResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id' => $this->id,
      'scopeType' => $this->scopeType,
      'newLeaveType' => [
        'id' => $this->newLeaveType->id ?? null,
        'code' => $this->newLeaveType->code ?? null,
        'leaveName' => $this->newLeaveType->leaveName ?? null,
      ],
      'sector' => [
        'id' => $this->sector->id ?? null,
        'name' => $this->sector->name ?? null,
      ],
      'designation' => [
        'id' => $this->designation->id ?? null,
        'name' => $this->designation->name ?? null,
      ],
      'department' => [
        'id' => $this->department->id ?? null,
        'name' => $this->department->name ?? null,
      ],
      'company' => [
        'id' => $this->company->id ?? null,
        'nameEn' => $this->company->nameEn ?? null,
      ],
      'employee' => [
        'id' => $this->employee->id ?? null,
        'emp_id' => $this->employee->emp_id ?? null,
        'first_name' => $this->employee->first_name ?? null,
        'last_name' => $this->employee->last_name ?? null,
      ],
      'accrualMethod' => $this->accrualMethod,
      'monthlyDays' => $this->monthlyDays !== null ? (float)$this->monthlyDays : null,
      'yearlyDays'  => $this->yearlyDays !== null ? (float)$this->yearlyDays : null,
      'probationMonths' => (int)$this->probationMonths,
      'prorataOnJoin' => (bool)$this->prorataOnJoin,
      'yearlyProrataAfterProbation' => (bool)$this->yearlyProrataAfterProbation,
      'compoffDaysPerHolidayWork' => $this->compoffDaysPerHolidayWork !== null ? (float)$this->compoffDaysPerHolidayWork : null,
      'compoffExpiryDays' => $this->compoffExpiryDays,
      'active' => (bool)$this->active,
      'effectiveFrom' => $this->effectiveFrom?->format('Y-m-d'),
      'effectiveTo'   => $this->effectiveTo?->format('Y-m-d'),
      'monthlyForOfficer' => $this->monthlyForOfficer !== null ? (float)$this->monthlyForOfficer : null,
      'monthlyForWorker'  => $this->monthlyForWorker !== null ? (float)$this->monthlyForWorker : null,
      'monthlyForSupervisor' => $this->monthlyForSupervisor !== null ? (float)$this->monthlyForSupervisor : null,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'status' => $this->status,
      'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
      'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
    ];
  }
}
