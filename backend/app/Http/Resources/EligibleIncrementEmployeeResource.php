<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Resources\Json\JsonResource;

class EligibleIncrementEmployeeResource extends JsonResource
{
    public function toArray($request)
    {
        $lastCount = $request->attributes->get('lastCountDate');
        $lastCount = $lastCount ? Carbon::parse($lastCount) : now();

        $joiningDate = $this->jDate ? Carbon::parse($this->jDate) : null;

        $years = 0;
        $months = 0;
        $days = 0;

        if ($joiningDate && $joiningDate->lte($lastCount)) {
            $diff = $joiningDate->diff($lastCount);
            $years = $diff->y;
            $months = $diff->m;
            $days = $diff->d;
        }

        $joiningSalary = (float) ($this->sGross ?? 0);

        $incrementProposal = 0;
        if (app()->bound(\App\Services\Increment\EligibleIncrementService::class)) {
            $incrementProposal = app(\App\Services\Increment\EligibleIncrementService::class)
                ->makeIncrementProposal($joiningSalary);
        }

        return [
            'id' => $this->id,
            'employeeId' => $this->employeeId,
            'nameWithCode' => trim(($this->employee->first_name ?? '') . ' ' . ($this->employee->last_name ?? '')) . ' (' . ($this->employee->emp_id ?? '') . ')',
            'employeeName' => trim(($this->employee->first_name ?? '') . ' ' . ($this->employee->last_name ?? '')),
            'employeeCode' => $this->employee->emp_id ?? null,

            'presentDesignation' => $this->designation->name ?? null,
            'proposedDesignation' => null,
            'unit' => $this->sector->name ?? null,

            'joiningDate' => $this->jDate,
            'lastCountDate' => $lastCount->format('Y-m-d'),
            'serviceAge' => "{$years} Y, {$months} M, {$days} D",

            'joiningSalary' => round($joiningSalary, 2),
            'incrementProposal' => round($incrementProposal, 2),
            'totalSalary' => round($joiningSalary + $incrementProposal, 2),

            'company' => $this->company ? [
                'id' => $this->company->id,
                'nameEn' => $this->company->nameEn,
            ] : null,

            'sector' => $this->sector ? [
                'id' => $this->sector->id,
                'name' => $this->sector->name,
            ] : null,

            'department' => $this->department ? [
                'id' => $this->department->id,
                'name' => $this->department->name,
            ] : null,

            'remarks' => null,
            'status' => $this->status,
        ];
    }
}
