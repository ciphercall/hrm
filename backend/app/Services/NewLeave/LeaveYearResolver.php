<?php

namespace App\Services\NewLeave;

use App\Models\NewLeaveYear;
use Illuminate\Support\Carbon;

class LeaveYearResolver
{
    public function resolveOpenYear(int $companyId, string $date): NewLeaveYear
    {
        $d = Carbon::parse($date)->toDateString();

        $year = NewLeaveYear::query()
            ->where('companyId', $companyId)
            ->where('status', 'open')
            ->where('startDate', '<=', $d)
            ->where('endDate', '>=', $d)
            ->first();

        if (!$year) {
            throw new \RuntimeException("No open leave year found for companyId={$companyId}, date={$d}");
        }
        return $year;
    }

    public function resolveByYear(int $companyId, int $year): ?NewLeaveYear
    {
        return NewLeaveYear::query()
            ->where('companyId', $companyId)
            ->where('year', $year)
            ->first();
    }
}
