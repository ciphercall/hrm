<?php

namespace App\Services;

use App\Models\Increment;

class IncrementSalaryService
{

    public function getIncrementSalaryMap(array $employeeIds, $startDate, $endDate)
    {

        if (empty($employeeIds)) {
            return [];
        }

        $increments = Increment::query()
            ->whereIn('employeeId', $employeeIds)
            ->whereBetween('incDate', [$startDate, $endDate])
            ->where('status', 'approved')
            ->orderBy('incDate', 'asc')
            ->get([
                'employeeId',
                'currSalary',
                'totalSalary',
                'incDate'
            ]);

        $map = [];

        foreach ($increments as $inc) {

            $eid = (int)$inc->employeeId;

            $map[$eid] = [
                'beforeIncSalary' => (float)$inc->currSalary,
                'afterIncSalary'  => (float)$inc->totalSalary,
                'incrementDate'   => $inc->incDate,
            ];
        }

        return $map;
    }
}