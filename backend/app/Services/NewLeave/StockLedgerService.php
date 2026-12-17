<?php

namespace App\Services\NewLeave;

use App\Models\NewLeaveLedger;
use App\Models\NewLeaveStock;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class StockLedgerService
{
    /**
     * Normal posting (non-zero days only)
     */
    public function post(
        int $employeeId,
        int $newLeaveYearId,
        int $newLeaveTypeId,
        string $trxType,
        float $days,
        string $trxDate,
        ?string $refTable = null,
        ?int $refId = null,
        ?string $note = null,
        ?int $crBy = null
    ) {
        if ($employeeId <= 0) throw new \RuntimeException("employeeId invalid");
        if ($newLeaveYearId <= 0) throw new \RuntimeException("newLeaveYearId invalid");
        if ($newLeaveTypeId <= 0) throw new \RuntimeException("newLeaveTypeId invalid");

        if ((float)$days === 0.0) {
            // ✅ 0 days হলে কিছুই পোস্ট হবে না (আপনি চাইলে throw করতে পারেন)
            return null;
        }

        $trxDate = Carbon::parse($trxDate)->toDateString();

        return DB::transaction(function () use (
            $employeeId, $newLeaveYearId, $newLeaveTypeId, $trxType, $days, $trxDate, $refTable, $refId, $note, $crBy
        ) {

            // ✅ idempotency (avoid duplicates)
            if ($refTable && $refId) {
                $exists = NewLeaveLedger::where('trxType', $trxType)
                    ->where('refTable', $refTable)
                    ->where('refId', $refId)
                    ->first();
                if ($exists) return $exists;
            }

            // Stock row
            $stock = NewLeaveStock::firstOrCreate(
                [
                    'employeeId' => $employeeId,
                    'newLeaveYearId' => $newLeaveYearId,
                    'newLeaveTypeId' => $newLeaveTypeId,
                ],
                [
                    'earned' => 0,
                    'used' => 0,
                    'adjusted' => 0,
                    'balance' => 0,
                    'lastUpdated' => $trxDate,
                ]
            );

            // Update buckets
            if (in_array($trxType, ['accrual','compoff_earn','year_reset'], true)) {
                $stock->earned += max(0, $days);
            } elseif ($trxType === 'usage' || $trxType === 'expire') {
                $stock->used += abs($days);
            } elseif ($trxType === 'adjustment') {
                $stock->adjusted += $days;
            }

            $stock->balance = ($stock->earned + $stock->adjusted) - $stock->used;
            $stock->lastUpdated = $trxDate;
            $stock->save();

            return NewLeaveLedger::create([
                'employeeId' => $employeeId,
                'newLeaveYearId' => $newLeaveYearId,
                'newLeaveTypeId' => $newLeaveTypeId,
                'trxDate' => $trxDate,
                'trxType' => $trxType,
                'days' => $days,
                'refTable' => $refTable,
                'refId' => $refId,
                'note' => $note,
                'crBy' => $crBy,
            ]);
        });
    }

    /**
     * ✅ Zero-opening init:
     * - creates stock row with 0 balance
     * - creates ledger row with days=0 (trxType=year_reset) as an "opening"
     * - idempotent by refTable+refId
     */
    public function initZeroOpening(
        int $employeeId,
        int $newLeaveYearId,
        int $newLeaveTypeId,
        string $trxDate,
        string $refTable,
        int $refId,
        ?int $crBy = null,
        ?string $note = 'Opening balance initialized (0)'
    ): void {
        if ($employeeId <= 0) throw new \RuntimeException("employeeId invalid");
        if ($newLeaveYearId <= 0) throw new \RuntimeException("newLeaveYearId invalid");
        if ($newLeaveTypeId <= 0) throw new \RuntimeException("newLeaveTypeId invalid");

        $trxDate = Carbon::parse($trxDate)->toDateString();

        DB::transaction(function () use (
            $employeeId, $newLeaveYearId, $newLeaveTypeId, $trxDate, $refTable, $refId, $crBy, $note
        ) {

            // ✅ create stock row (0 balance) if missing
            NewLeaveStock::firstOrCreate(
                [
                    'employeeId' => $employeeId,
                    'newLeaveYearId' => $newLeaveYearId,
                    'newLeaveTypeId' => $newLeaveTypeId,
                ],
                [
                    'earned' => 0,
                    'used' => 0,
                    'adjusted' => 0,
                    'balance' => 0,
                    'lastUpdated' => $trxDate,
                ]
            );

            // ✅ create opening ledger once (days=0 allowed here)
            $exists = NewLeaveLedger::where('trxType', 'year_reset')
                ->where('refTable', $refTable)
                ->where('refId', $refId)
                ->first();

            if ($exists) return;

            NewLeaveLedger::create([
                'employeeId' => $employeeId,
                'newLeaveYearId' => $newLeaveYearId,
                'newLeaveTypeId' => $newLeaveTypeId,
                'trxDate' => $trxDate,
                'trxType' => 'year_reset',
                'days' => 0, // ✅ opening = 0
                'refTable' => $refTable,
                'refId' => $refId,
                'note' => $note,
                'crBy' => $crBy,
            ]);
        });
    }
}
