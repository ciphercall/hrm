<?php

namespace App\Services\Increment;

use App\Models\EmployeeFacility;
use Carbon\Carbon;

class EligibleIncrementService
{
    public function getEligibleEmployees(array $filters): array
    {
        $sectorId = $filters['sectorId'] ?? 'all';
        $month = $filters['month'] ?? null;
        $year = $filters['year'] ?? null;
        $duration = (int) ($filters['duration'] ?? 6);
        $perPage = (int) ($filters['per_page'] ?? 100);
        $status = strtolower($filters['status'] ?? 'approved');

        $lastCount = $this->resolveLastCountDate(
            $filters['lastCount'] ?? null,
            $month,
            $year
        );

        // exact duration bracket
        $toJoinDate = $lastCount->copy()->subMonths($duration)->startOfDay();
        $fromJoinDate = $lastCount->copy()->subMonths($duration + 1)->addDay()->startOfDay();

        $query = EmployeeFacility::query()
            ->with([
                'employee:id,first_name,last_name,emp_id',
                'company:id,nameEn',
                'sector:id,name',
                'department:id,name',
                'designation:id,name,facilityType,leaveCount,departmentId',
            ])
            ->whereRaw('LOWER(status) = ?', [$status])
            ->whereNotNull('jDate')
            ->whereBetween('jDate', [
                $fromJoinDate->toDateString(),
                $toJoinDate->toDateString()
            ])
            ->whereDoesntHave('increments', function ($q) use ($lastCount) {
                $q->whereRaw('LOWER(status) = ?', ['approved'])
                  ->whereDate('incDate', '<=', $lastCount->toDateString());
            });

        if (!empty($sectorId) && strtolower((string)$sectorId) !== 'all') {
            $query->where('sectorId', $sectorId);
        }

        $query->orderBy('sectorId')
              ->orderBy('jDate')
              ->orderBy('employeeId');

        $rows = $query->paginate($perPage);

        return [
            'rows' => $rows,
            'meta' => [
                'sectorId' => $sectorId,
                'month' => $month,
                'year' => $year,
                'duration' => $duration,
                'lastCount' => $lastCount->toDateString(),
                'joinDateFrom' => $fromJoinDate->toDateString(),
                'joinDateTo' => $toJoinDate->toDateString(),
                'status' => $status,
            ]
        ];
    }

    private function resolveLastCountDate($lastCount = null, $month = null, $year = null): Carbon
    {
        if (!empty($lastCount)) {
            return Carbon::parse($lastCount)->endOfDay();
        }

        if (!empty($month) && !empty($year)) {
            return Carbon::createFromDate((int)$year, (int)$month, 1)->endOfMonth()->endOfDay();
        }

        return now()->endOfMonth()->endOfDay();
    }

    public function makeIncrementProposal($salary): float
    {
        $salary = (float) $salary;

        if ($salary <= 10000) return 1000;
        if ($salary <= 15000) return 1000;
        if ($salary <= 20000) return 1500;
        if ($salary <= 25000) return 2000;

        return 2500;
    }
}