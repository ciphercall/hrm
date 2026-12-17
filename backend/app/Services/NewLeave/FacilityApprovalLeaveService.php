<?php

namespace App\Services\NewLeave;

use App\Models\EmployeeFacility;
use Illuminate\Support\Facades\DB;

class FacilityApprovalLeaveService
{
    public function __construct(
        protected FacilityLeaveInitService $initService
    ) {}

    /**
     * Approve facility (one-way) + post leave stock/ledger
     *
     * Rules:
     * - if already approved => block
     * - if status not approved => no ledger/stock
     * - on first approved => post join-month accrual
     */
    public function approveOnce(int $facilityId, int $monthlyLeaveTypeId, int $appBy): void
    {
        DB::transaction(function () use ($facilityId, $monthlyLeaveTypeId, $appBy) {

            $facility = EmployeeFacility::lockForUpdate()->findOrFail($facilityId);

            $prev = strtolower(trim((string)$facility->status));

            // ✅ approved হলে আর change হবে না
            if ($prev === 'approved') {
                throw new \RuntimeException("Already approved. Status can't be changed.");
            }

            // ✅ set approved
            $facility->status = 'approved';
            $facility->appBy = $appBy;
            $facility->save();

            // ✅ now post stock+ledger (join-month prorata rules inside)
            $this->initService->onFacilityApproved($facilityId, $monthlyLeaveTypeId, $appBy);
        });
    }
}
