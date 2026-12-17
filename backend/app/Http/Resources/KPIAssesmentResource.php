<?php

namespace App\Http\Resources;

use DateTime;
use Illuminate\Http\Resources\Json\JsonResource;

class KPIAssesmentResource extends JsonResource
{
    public function toArray($request)
    {
        $monthDateTime = new DateTime($this->month);
        $formattedMonth = $monthDateTime->format('F Y');
        return [
            'id' => $this->id,
            'name' => $this->name,
            'assessmentFor' => $this->assessmentFor,
            'totalMark' => $this->totalMark,
            'sector' => new SectorResource($this->sector),
            'department' => [
                'id' => $this->department->id ?? null,
                'name' => $this->department->name ?? null,
              ],
            'weeklyOrMonthly' => $this->weeklyOrMonthly,
            'month' => $formattedMonth,
            'status' => $this->status
        ];
    }
}