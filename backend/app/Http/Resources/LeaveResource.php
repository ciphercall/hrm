<?php
namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class LeaveResource extends JsonResource
{
  /**
   * Transform the resource into an array.
   *
   * @param  \Illuminate\Http\Request  $request
   * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
   */
  public function toArray($request)
  {
    $startDate = Carbon::parse($this->startDate);
    $endDate = Carbon::parse($this->endDate);
    $duration = $startDate->diffInDays($endDate) + 1; // Adding 1 to include both start and end date in duration

    return [
      'id' => $this->id,
      'employee' => isset($this->employee->id) ? [
        'id' => $this->employee->id,
        'emp_id' => $this->employee->emp_id,
        'first_name' => $this->employee->first_name,
        'last_name' => $this->employee->last_name
      ] : null,
      'leaveType' => new LeaveTypeResource($this->leaveType),
      'startDate' => $this->startDate,
      'endDate' => $this->endDate,
      'duration' => $duration, // Include the calculated duration
      'note' => $this->note,
      'reason' => $this->reason,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'status' => $this->status,
      'document' =>  config('app.url')  . '/' . 'document/' . $this->document,
    ];
  }
}
