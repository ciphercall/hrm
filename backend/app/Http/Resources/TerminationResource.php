<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TerminationResource extends JsonResource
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
      'employee' => [
        'id' => $this->employee->id,
        'emp_id' => $this->employee->emp_id,
        'first_name' => $this->employee->first_name,
        'last_name' => $this->employee->last_name
      ],
      'sector' => [
        'id' => $this->sector->id ?? null,
        'name' => $this->sector->name ?? null,
      ],
      'terminationType' => $this->terminationType,
      'noticeDate' => $this->noticeDate,
      'terminationDate' => $this->terminationDate,
      'pfStatus' => $this->pfStatus,
      'salaryStatus' => $this->salaryStatus,
      'attendanceStatus' => $this->attendanceStatus,
      'messStatus' => $this->messStatus,
      'serviceStatus' => $this->serviceStatus,
      'attachment' =>  config('app.url')  . '/' . 'attachment/' . $this->attachment,
      'others' => $this->others,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'note' => $this->note,
      'status' => $this->status,
    ];
  }
}