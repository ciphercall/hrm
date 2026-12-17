<?php

namespace App\Http\Resources;

use App\Models\User;

use Illuminate\Http\Resources\Json\JsonResource;

class CircularResource extends JsonResource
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
      'cId' => $this->cId,
      'cName' => $this->cName,
      'campaignType' => $this->campaignType,
      'department' => new DepartmentResource($this->department),
      'designation' => new DesignationResource($this->designation),
      'education' => $this->education,
      'qualification' => $this->qualification,
      'age' => $this->age,
      'jobType' => $this->jobType,
      'experience' => $this->experience,
      'salaryRange' => $this->salaryRange,
      'vacancy' => $this->vacancy,
      'postDate' => $this->postDate,
      'lastDate' => $this->lastDate,
      'employee' => [
        'id' => $this->employee ? $this->employee->id : null,
        'emp_id' => $this->employee ? $this->employee->emp_id : null,
        'first_name' => $this->employee ? $this->employee->first_name : null,
        'last_name' => $this->employee ? $this->employee->last_name : null,
      ],
      'crBy' => $this->crBy ?  User::find($this->crBy)->name : null,
      'description' => $this->description,
      'status' => $this->status,

    ];
  }
}