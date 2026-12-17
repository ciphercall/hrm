<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeFacilityResource extends JsonResource
{
  /**
   * Transform the resource into an array.
   *
   * @param  \Illuminate\Http\Request  $request
   * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
   */
  public function toArray($request)
  {
    return [
      'id' => $this->id,
      // 'employeeName' => $this->employee,
      'employeeName' => $this->employee->first_name . ' ' . $this->employee->last_name . ' (' . $this->employee->emp_id . ')',
      'employeeIdString' => $this->employee->emp_id,
      'employeeId' => $this->employee->id,
      'employeeType' => $this->employeeType,
      'company' => [
        'id' => $this->company->id,
        'nameEn' => $this->company->nameEn,
      ],
      'sector' => [
        'id' => $this->sector->id,
        'name' => $this->sector->name,
      ],
      'department' => [
        'id' => $this->department->id,
        'name' => $this->department->name,
      ],
      // 'designation' => new DesignationResource($this->designation),
      'designation' => $this->designation ? [
        'id' => $this->designation->id,
        'name' => $this->designation->name,
        'facilityType' => $this->designation->facilityType,
        'leaveCount' => $this->designation->leaveCount,
        'department' => $this->department,

      ] : null,
      'shift' => [
        'id' => $this->shift->id,
        'shiftName' => $this->shift->shiftName,
        'sector' => $this->sector,
      ],
      'fDate' => $this->fDate,
      'jDate' => $this->jDate,
      'mobileBill' => $this->mobileBill,
      'probationPeriod' => $this->probationPeriod,
      'sGross' => $this->sGross,
      'basics' => $this->basics,
      'houses' => $this->houses,
      'medicals' => $this->medicals,
      'foods' => $this->foods,
      'pf' => $this->pf,
      'tLeave' => $this->tLeave,
      'mess' => $this->mess,
      'quarter' => $this->quarter,
      'serviceBill' => $this->serviceBill,
      'zoneId' => $this->zoneId,
      'loanF' => $this->loanF,
      'tax' => $this->tax,
      'tadaBill' => $this->tadaBill,
      'others' => $this->others,
      'othersPayable' => $this->othersPayable,
      'paymentMethod' => $this->paymentMethod,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,

      'isFromFarm' => $this->isFromFarm,
      'isSalesPerson' => (bool) $this->isSalesPerson,
      'eligibleLeaves' => $this->eligibleLeaves,
      'note' => $this->note,
      'status' => $this->status,
    ];
  }
}
