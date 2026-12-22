<?php

namespace App\Services\NewLeave;

use App\Models\Leave; // your old Leave model
use App\Models\EmployeeFacility;
use App\Pcns\Events as PcnsEvents;
use App\Pcns\Outbox as PcnsOutbox;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
class LeaveStatusService
{
    public function __construct(
        protected EmployeeContextResolver $ctxResolver,
        protected LeaveYearResolver $yearResolver,
        protected StockLedgerService $stockLedger,
        protected AttendanceLeaveSyncService $attSync
    ) {}

    /**
     * Change leave status and sync with NEW stock+ledger
     * Rules:
     * - approved => usage (-days) if Paid leave
     * - declined => if previously approved, restore (+days) and add reversal ledger
     */
    public function changeStatusold(int $leaveId, string $newStatus, int $appBy): void
    {
        DB::transaction(function () use ($leaveId, $newStatus, $appBy) {

            /** @var Leave $leave */
            $leave = Leave::with('leaveType')->lockForUpdate()->findOrFail($leaveId);

            $prevStatus = strtolower(trim((string)$leave->status));
            $nextStatus = strtolower(trim((string)$newStatus));

            // actor (auth user or fallback)
            $actor = Auth::user() ?: User::find($appBy);

            $isAdmin = (bool)($actor->isAdmin ?? false);
            $isSuperAdmin = (bool)($actor->isSuperAdmin ?? false);

            // ✅ Optional: only admin/superadmin can change status at all
            if (!$isAdmin && !$isSuperAdmin) {
                throw new \RuntimeException("You are not allowed to change leave status.");
            }

            // ✅ once approved => cannot change (except superadmin)
            if ($prevStatus === 'approved' && !$isSuperAdmin) {
                throw new \RuntimeException("Already approved. Status can't be changed.");
            }

            // ✅ prevent same status update
            if ($prevStatus === $nextStatus) {
                throw new \RuntimeException("Already in '{$nextStatus}' status.");
            }

            // Duration (inclusive)
            $duration = $this->leaveDuration($leave); // float/int
            if ($duration <= 0) $duration = 0;

            // Facility (for old tLeave logic)
            $facility = EmployeeFacility::where('employeeId', $leave->employeeId)->lockForUpdate()->first();

            // Paid?
            $isPaid = (int)($leave->leaveType->isPaid ?? 0) === 1;

            /**
             * CASE-1: APPROVED
             * Only apply if transitioning into approved
             */
            if ($nextStatus === 'approved') {

                // 1) OLD tLeave logic (exactly like yours, but safe)
                if ($facility && $duration > 0) {
                    if (($facility->tLeave ?? 0) <= 0 || $duration > ($facility->tLeave ?? 0)) {
                        $excessLeave = $duration - ($facility->tLeave ?? 0);
                        $facility->tLeave = -$excessLeave;
                    } else {
                        if ($isPaid) {
                            $facility->tLeave = ($facility->tLeave ?? 0) - $duration;
                        }
                    }
                    $facility->save();
                }

                // 2) NEW stock+ledger usage (paid leave only)
                if ($isPaid && $duration > 0) {
                    $this->postUsage($leave, $duration, $appBy);
                }

                $this->attSync->applyLeaveToExistingAttendanceBoth($leave);

                // update leave row
                $leave->status = $newStatus;
                $leave->appBy = $appBy;
                $leave->save();

                return;
            }

            /**
             * CASE-2: DECLINED (or any non-approved)
             * If previous was approved => restore
             */
            if ($prevStatus === 'approved') {

                // 1) OLD tLeave restore (only paid leave was deducted)
                if ($facility && $duration > 0 && $isPaid) {
                    $facility->tLeave = ($facility->tLeave ?? 0) + $duration;
                    $facility->save();
                }

                // 2) NEW stock+ledger restore (paid leave only)
                if ($isPaid && $duration > 0) {
                    $this->reverseUsage($leave, $duration, $appBy, $nextStatus);
                }
            }

            // update leave row
            $leave->status = $newStatus;
            $leave->appBy = $appBy;
            $leave->save();
        });
    }
    public function changeStatus(int $leaveId, string $newStatus, int $appBy): void
    {
        DB::transaction(function () use ($leaveId, $newStatus, $appBy) {

            /** @var Leave $leave */
            $leave = Leave::with('leaveType')->lockForUpdate()->findOrFail($leaveId);

            $prevStatus = strtolower(trim((string) $leave->status));
            $nextStatus = strtolower(trim((string) $newStatus));

            $actor = Auth::user() ?: User::find($appBy);
            if (!$actor) throw new \RuntimeException("Invalid user.");

            $isAdmin = (bool) (data_get($actor, 'isAdmin') ?? data_get($actor, 'is_admin') ?? false);
            $isSuperAdmin = (bool) (data_get($actor, 'isSuperAdmin') ?? data_get($actor, 'is_super_admin') ?? false);

            // ✅ Rule-1: pending হলে ANY user approve করতে পারবে
            if ($nextStatus === 'approved' && $prevStatus !== 'pending' && !($isAdmin || $isSuperAdmin)) {
                throw new \RuntimeException("Only admin/superadmin can approve non-pending leave.");
            }

            // ✅ Rule-2: once approved, only admin/superadmin can change it
            if ($prevStatus === 'approved' && !($isAdmin || $isSuperAdmin)) {
                throw new \RuntimeException("Already approved. Only admin/superadmin can change it.");
            }

            // ✅ prevent same status update
            if ($prevStatus === $nextStatus) {
                throw new \RuntimeException("Already in '{$nextStatus}' status.");
            }


            // Duration (inclusive)
            $duration = $this->leaveDuration($leave); // float/int
            if ($duration <= 0) $duration = 0;

            // Facility (for old tLeave logic)
            $facility = EmployeeFacility::where('employeeId', $leave->employeeId)
                ->lockForUpdate()
                ->first();

            // Paid?
            $isPaid = (int)($leave->leaveType->isPaid ?? 0) === 1;

            /**
             * CASE-1: APPROVED
             * Only apply if transitioning into approved
             */
            if ($nextStatus === 'approved') {

                // 1) OLD tLeave logic
                if ($facility && $duration > 0) {
                    if (($facility->tLeave ?? 0) <= 0 || $duration > ($facility->tLeave ?? 0)) {
                        $excessLeave = $duration - ($facility->tLeave ?? 0);
                        $facility->tLeave = -$excessLeave;
                    } else {
                        if ($isPaid) {
                            $facility->tLeave = ($facility->tLeave ?? 0) - $duration;
                        }
                    }
                    $facility->save();
                }

                // 2) NEW stock+ledger usage (paid leave only)
                if ($isPaid && $duration > 0) {
                    $this->postUsage($leave, $duration, $appBy);
                }

                $this->attSync->applyLeaveToExistingAttendanceBoth($leave);

                // update leave row
                $leave->status = $newStatus;
                $leave->appBy  = $appBy;
                $leave->save();

                // PCNS: announce the approval from inside the status transaction.
                $this->notifyStatus((int) $leave->id, 'approved');

                return;
            }

            /**
             * CASE-2: DECLINED (or any non-approved)
             * If previous was approved => restore
             */
            if ($prevStatus === 'approved') {

                // 1) OLD tLeave restore (only paid leave was deducted)
                if ($facility && $duration > 0 && $isPaid) {
                    $facility->tLeave = ($facility->tLeave ?? 0) + $duration;
                    $facility->save();
                }

                // 2) NEW stock+ledger restore (paid leave only)
                if ($isPaid && $duration > 0) {
                    $this->reverseUsage($leave, $duration, $appBy, $nextStatus);
                }
            }

            // update leave row
            $leave->status = $newStatus;
            $leave->appBy  = $appBy;
            $leave->save();

            // PCNS: declined and rejected both map to the rejected event.
            if (in_array($nextStatus, ['declined', 'rejected'], true)) {
                $this->notifyStatus((int) $leave->id, 'rejected');
            }
        });
    }

    /**
     * Emit a PCNS leave decision event for the row that just changed.
     */
    private function notifyStatus(int $leaveId, string $event): void
    {
        $record = PcnsEvents::leave($leaveId);
        if ($record) {
            PcnsOutbox::emit(PcnsEvents::app().'.leave.'.$event, $record);
        }
    }

    /**
     * Post usage (-days) to new_leave_ledgers/stocks
     * idempotent by refTable/refId + trxType
     */
    private function postUsage(Leave $leave, float $duration, int $appBy): void
    {
        $start = Carbon::parse($leave->startDate)->toDateString();

        $ctx = $this->ctxResolver->getContext((int)$leave->employeeId);
        $companyId = (int)($ctx['companyId'] ?? 3);
        $year = $this->yearResolver->resolveOpenYear($companyId, $start);

        // usage = negative
        $this->stockLedger->post(
            (int)$leave->employeeId,
            (int)$year->id,
            (int)$leave->leaveTypeId,     // mapping: leave_types.id
            'usage',
            -1 * (float)$duration,
            $start,
            'leaves',
            (int)$leave->id,
            "Leave approved usage ({$leave->startDate} to {$leave->endDate})",
            $appBy
        );
    }

    /**
     * Reverse previously posted usage by inserting compensating entry
     * We'll use trxType = 'adjustment' (+days) OR you can use 'usage' (+days) but better adjustment.
     * We keep it idempotent by using refTable='leaves_reverse' and same leaveId.
     */
    private function reverseUsage(Leave $leave, float $duration, int $appBy, string $newStatus): void
    {
        $trxDate = Carbon::parse($leave->startDate)->toDateString();

        $ctx = $this->ctxResolver->getContext((int)$leave->employeeId);
        $companyId = (int)($ctx['companyId'] ?? 3);
        $year = $this->yearResolver->resolveOpenYear($companyId, $trxDate);

        // restore = positive days
        $this->stockLedger->post(
            (int)$leave->employeeId,
            (int)$year->id,
            (int)$leave->leaveTypeId,
            'adjustment',
            +1 * (float)$duration,
            $trxDate,
            'leaves_reverse',            // different refTable so uniqueness doesn't conflict with original usage
            (int)$leave->id,
            "Leave {$newStatus} → restore balance (reverse approved usage)",
            $appBy
        );
    }

    /**
     * Inclusive duration in days: startDate..endDate
     */
    private function leaveDuration(Leave $leave): float
    {
        $start = Carbon::parse($leave->startDate)->startOfDay();
        $end = Carbon::parse($leave->endDate)->startOfDay();
        return (float)($start->diffInDays($end) + 1);
    }
}
