<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewAttendanceInfoResource extends JsonResource
{
  public function toArray($request)
  {
    return [
      'id'            => $this->id,
      'sector' => [
        'id' => $this->sector->id ?? null,
        'name' => $this->sector->name ?? null,
      ],
      'shift' => [
        'id' => $this->shift->id ?? null,
        'shiftName' => $this->shift->shiftName ?? null,
        // 'sector' => $this->sector ?? null,
      ],
      'attDate'        => $this->attDate?->format('Y-m-d'),
      'presentCount'   => (int)$this->presentCount,
      'absentCount'    => (int)$this->absentCount,
      'leaveCount'     => (int)$this->leaveCount,
      'holidayCount'   => (int)$this->holidayCount,
      'status'         => $this->status,
      'crBy' => $this->createdBy ? $this->createdBy->name : null,
      'appBy' => $this->approvedBy ? $this->approvedBy->name : null,
      'approved_at'    => $this->approved_at?->format('Y-m-d H:i:s'),

      // ✅ load details only when requested (fast)
      'details' => NewAttendanceDetailResource::collection(
        $this->whenLoaded('details')
      ),
    ];
  }
}