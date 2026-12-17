<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeTransferResource extends JsonResource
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
      //    'company' => new CompanyResource($this->company),
      //    'employee' => new EmployeeResource($this->employee),
      //    'department' => new DepartmentResource($this->department),
      //    'designation' => new DesignationResource($this->designation),
      //    'sector' => new SectorResource($this->sector),
      //    'shift' => new ShiftResource($this->shift),

      'companyId' => $this->companyId,
      'companyName' => $this->company->nameEn,
      // 'employeeId' => $this->employeeId,
      'employeeName' => $this->employee->first_name . ' ' . $this->employee->last_name . ' (' . $this->employee->emp_id . ')',
      'employeeIdString' => $this->employee->emp_id,
      'employeeId' => $this->employee->id,
      'departmentId' => $this->departmentId,
      'departmentName' => $this->department->name,
      'designationId' => $this->designationId,
      'designationName' => $this->designation->name,
      'sectorId' => $this->sectorId,
      'shiftId' => isset($this->shift->id) ? $this->shift->id : null,
      'shiftName' => isset($this->shift->shiftName) ? $this->shift->shiftName : null,
      'sectorName' => isset($this->sector->name) ? $this->sector->name : null,
      'transferDate' => $this->transferDate,
      'updateDate' => $this->updated_at,
      'description' => $this->description,
      'status' => $this->status,
      'crBy' => $this->createdBy->name,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,

    ];
  }
}
