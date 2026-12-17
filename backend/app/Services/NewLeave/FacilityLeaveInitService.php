<?php

namespace App\Services\NewLeave;

use App\Models\EmployeeFacility;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class FacilityLeaveInitService
{
    public function __construct(
        protected LeaveYearResolver $yearResolver,
        protected StockLedgerService $stockLedger
    ) {}

    /**
     * RULES:
     * - Only when status approved
     * - sectorId=1 => 0 leave (skip)
     * - facilityType comes from designations.facilityType (Officer/Worker)
     * - This proration rule works ONLY for departmentId=6
     * - join date from employee_facilities.jDate
     */
    public function onFacilityApproved(int $facilityId, int $monthlyLeaveTypeId, int $appBy): void
    {
        DB::transaction(function () use ($facilityId, $monthlyLeaveTypeId, $appBy) {

            $facility = EmployeeFacility::lockForUpdate()->findOrFail($facilityId);

            // ✅ Approved/approved accept
            $status = strtolower(trim((string)$facility->status));
            if ($status !== 'approved') return;

            // ✅ sectorId=1 (HO) => opening row create with balance 0
            if ((int)($facility->sectorId ?? 0) === 1) {

                $employeeId = (int)$facility->employeeId;
                $companyId  = (int)($facility->companyId ?? 3);

                $joinDate = $facility->jDate ?? null;
                if (!$joinDate) {
                    throw new \RuntimeException("Missing jDate for facilityId={$facility->id}");
                }

                // which leave type gets HO yearly 7 later? set it here (example: 2)
                $hoYearlyLeaveTypeId = 2;

                // resolve leave year by joinDate
                $year = $this->yearResolver->resolveOpenYear($companyId, $joinDate);

                // ✅ create stock+ledger opening with 0 balance
                $this->stockLedger->initZeroOpening(
                    $employeeId,
                    (int)$year->id,
                    (int)$hoYearlyLeaveTypeId,
                    $joinDate,
                    'employee_facilities_opening',
                    (int)$facility->id,
                    $appBy,
                    'HO opening balance initialized (0) on facility approval'
                );

                return; // ✅ HO monthly accrual not posted here
            }

            $employeeId = (int)($facility->employeeId ?? 0);
            if ($employeeId <= 0) {
                throw new \RuntimeException("employeeId missing for facilityId={$facilityId}");
            }

            // ✅ join date must exist (your column: jDate)
            $joinDate = $facility->jDate ?? null;
            if (!$joinDate) {
                throw new \RuntimeException("Join date missing. Set employee_facilities.jDate (facilityId={$facilityId})");
            }

            $join = Carbon::parse($joinDate)->toDateString();
            $joinDay = (int)Carbon::parse($join)->day;

            // ✅ designation -> facilityType + departmentId
            $designationId = (int)($facility->designationId ?? 0);
            if ($designationId <= 0) {
                throw new \RuntimeException("designationId missing for facilityId={$facilityId}");
            }

            $desig = DB::table('designations')
                ->select('id','departmentId','facilityType')
                ->where('id', $designationId)
                ->first();

            if (!$desig) {
                throw new \RuntimeException("Designation not found. designationId={$designationId}");
            }

            $departmentId = (int)($desig->departmentId ?? 0);
            $facilityType = strtolower(trim((string)($desig->facilityType ?? ''))); // officer/worker

            // ✅ This rule ONLY for department=6
            if ($departmentId !== 6) return;

            $days = $this->computeJoinMonthDaysDept6($facilityType, $joinDay);

            if ($days <= 0) {
                throw new \RuntimeException("No proration matched (dept=6). type={$facilityType}, joinDay={$joinDay}, facilityId={$facilityId}");
            }

            $companyId = (int)($facility->companyId ?? 3);

            // ✅ must have open leave year covering join date
            $year = $this->yearResolver->resolveOpenYear($companyId, $join);

            // ✅ post accrual (idempotent if your StockLedgerService has uq on trxType+refTable+refId)
            $this->stockLedger->post(
                $employeeId,
                (int)$year->id,
                (int)$monthlyLeaveTypeId,
                'accrual',
                (float)$days,
                $join,
                'employee_facilities',
                (int)$facility->id,
                "Dept=6 join month prorata leave (type={$facilityType}, join={$join})",
                $appBy
            );
        });
    }

    /**
     * Dept=6 rule:
     * - Officer: full=4; join 1-7=4, 8-15=3, 16-21=2, 22-31=1
     * - Worker:  full=3; join 1-5=3, 6-15=2, 16-31=1
     */
    private function computeJoinMonthDaysDept6(string $facilityType, int $joinDay): float
    {
        if ($facilityType === 'officer') {
            if ($joinDay >= 1 && $joinDay <= 7)  return 4;
            if ($joinDay >= 8 && $joinDay <= 15) return 3;
            if ($joinDay >= 16 && $joinDay <= 21) return 2;
            if ($joinDay >= 22 && $joinDay <= 31) return 1;
            return 0;
        }

        if ($facilityType === 'worker' || $facilityType === 'supervisor') {
            if ($joinDay >= 1 && $joinDay <= 5)  return 3;
            if ($joinDay >= 6 && $joinDay <= 15) return 2;
            if ($joinDay >= 16 && $joinDay <= 31) return 1;
            return 0;
        }

        return 0;
    }
}
