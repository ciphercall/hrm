<?php

namespace App\Services\NewLeave;

use App\Models\Employee;

class EmployeeContextResolver
{
    /**
     * Returns employee context for policy resolution.
     * Expected to work with your existing Employee::with(['facility.company','facility.sector','facility.department','facility.designation'])
     */
    public function getContext(int $employeeId): array
    {
        $e = Employee::with(['facility.company','facility.sector','facility.department','facility.designation'])
            ->find($employeeId);

        if (!$e) {
            return [
                'employeeId' => $employeeId,
                'companyId' => null,
                'sectorId' => null,
                'departmentId' => null,
                'designationId' => null,
                'facilityType' => null, // Officer/Worker/Supervisor etc
                'joinDate' => null,
            ];
        }

        $f = $e->facility;

        return [
            'employeeId' => $employeeId,
            'companyId' => $f?->company?->id ?? $f?->companyId ?? $e->companyId ?? null,
            'sectorId' => $f?->sector?->id ?? $f?->sectorId ?? $e->sectorId ?? null,
            'departmentId' => $f?->department?->id ?? $f?->departmentId ?? $e->departmentId ?? null,
            'designationId' => $f?->designation?->id ?? $f?->designationId ?? $e->designationId ?? null,
            'facilityType' => $f?->facilityType ?? $e->facilityType ?? null,
            'joinDate' => $e->joining_date ?? $e->joinDate ?? $e->joiningDate ?? null,
        ];
    }

    /**
     * Employee list for accrual run.
     * Filter keys: companyId, sectorId, departmentId, designationId
     */
    public function listEmployeeIds(array $filters = []): array
    {
        $q = Employee::query();

        // if you have soft deletes
        if (in_array('Illuminate\Database\Eloquent\SoftDeletes', class_uses(Employee::class))) {
            $q->whereNull('deleted_at');
        }

        // if your schema uses facility table, you can refine here later.
        if (!empty($filters['sectorId'])) $q->where('sectorId', $filters['sectorId']);
        if (!empty($filters['companyId'])) $q->where('companyId', $filters['companyId']);
        if (!empty($filters['departmentId'])) $q->where('departmentId', $filters['departmentId']);
        if (!empty($filters['designationId'])) $q->where('designationId', $filters['designationId']);

        return $q->pluck('id')->all();
    }
}
