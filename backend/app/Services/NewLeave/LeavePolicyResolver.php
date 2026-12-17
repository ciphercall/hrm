<?php

namespace App\Services\NewLeave;

use App\Models\NewLeavePolicy;
use Illuminate\Support\Carbon;

class LeavePolicyResolver
{
    public function resolve(int $newLeaveTypeId, array $ctx, string $date): ?NewLeavePolicy
    {
        $d = Carbon::parse($date)->toDateString();

        return NewLeavePolicy::query()
            ->where('newLeaveTypeId', $newLeaveTypeId)
            ->where('active', true)
            ->where('status', 'approved')
            ->where(function ($q) use ($d) {
                $q->whereNull('effectiveFrom')->orWhere('effectiveFrom', '<=', $d);
            })
            ->where(function ($q) use ($d) {
                $q->whereNull('effectiveTo')->orWhere('effectiveTo', '>=', $d);
            })
            ->where(function ($q) use ($ctx) {
                $q->where(function ($x) use ($ctx) {
                    $x->where('scopeType', 'employee')->where('employeeId', $ctx['employeeId'] ?? null);
                })
                ->orWhere(function ($x) use ($ctx) {
                    $x->where('scopeType', 'designation')->where('designationId', $ctx['designationId'] ?? null);
                })
                ->orWhere(function ($x) use ($ctx) {
                    $x->where('scopeType', 'department')->where('departmentId', $ctx['departmentId'] ?? null);
                })
                ->orWhere(function ($x) use ($ctx) {
                    $x->where('scopeType', 'sector')->where('sectorId', $ctx['sectorId'] ?? null);
                })
                ->orWhere(function ($x) {
                    $x->where('scopeType', 'global');
                });
            })
            ->orderByRaw("FIELD(scopeType,'employee','designation','department','sector','global')")
            ->orderByDesc('id')
            ->first();
    }
}
