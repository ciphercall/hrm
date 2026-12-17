<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewLeaveAdjustmentRequest;
use App\Http\Resources\NewLeaveAdjustmentResource;
use App\Models\NewLeaveAdjustment;
use Illuminate\Support\Facades\DB;

class NewLeaveAdjustmentController extends Controller
{

    public function index(Request $r)
{
    $q = NewLeaveAdjustment::query()->select([
        'id','employeeId','newLeaveYearId','newLeaveTypeId',
        'adjustmentDays','reason','adjustedBy','crBy','appBy',
        'status','created_at','updated_at'
    ]);

    $q->when($r->employeeId, fn($qq) => $qq->where('employeeId', $r->employeeId));
    $q->when($r->newLeaveYearId, fn($qq) => $qq->where('newLeaveYearId', $r->newLeaveYearId));
    $q->when($r->newLeaveTypeId, fn($qq) => $qq->where('newLeaveTypeId', $r->newLeaveTypeId));
    $q->when($r->status, fn($qq) => $qq->where('status', $r->status));

    $q->when($r->fromDate, fn($qq) => $qq->whereDate('created_at', '>=', $r->fromDate));
    $q->when($r->toDate, fn($qq) => $qq->whereDate('created_at', '<=', $r->toDate));

    if ($r->filled('include')) {
        $incs = array_filter(explode(',', (string)$r->include));
        $allow = ['employee','leaveYear','leaveType'];
        $incs = array_values(array_intersect($incs, $allow));
        if ($incs) $q->with($incs);
    }

    $limit = (int)($r->limit ?? 50);
    $limit = max(1, min($limit, 200));

    return NewLeaveAdjustmentResource::collection(
        $q->orderByDesc('id')->paginate($limit)
    );
}


    public function store(NewLeaveAdjustmentRequest $r)
    {
        $uid = auth()->id();

        $data = [
            'employeeId'     => $r->employeeId,
            'newLeaveYearId' => $r->newLeaveYearId,
            'newLeaveTypeId' => $r->newLeaveTypeId,
            'adjustmentDays' => $r->adjustmentDays ?? 0,
            'reason'         => $r->reason,
            'adjustedBy'     => $r->adjustedBy ?? $uid,
            'crBy'           => $uid,
            'status'         => $r->status ?? 'pending',
            'created_at'     => now(),
            'updated_at'     => now(),
        ];

        $id = DB::table('new_leave_adjustments')->insertGetId($data);

        $row = NewLeaveAdjustment::find($id);
        return new NewLeaveAdjustmentResource($row);
    }

    public function show(Request $r, $id)
    {
        $q = NewLeaveAdjustment::query();

        if ($r->filled('include')) {
            $incs = array_filter(explode(',', (string) $r->include));
            $allow = ['employee','leaveYear','leaveType'];
            $incs = array_values(array_intersect($incs, $allow));
            if ($incs) $q->with($incs);
        }

        $row = $q->findOrFail($id);
        return new NewLeaveAdjustmentResource($row);
    }


    public function update(NewLeaveAdjustmentRequest $r, $id)
    {
        $uid = auth()->id();

        $update = [
            'employeeId'     => $r->employeeId,
            'newLeaveYearId' => $r->newLeaveYearId,
            'newLeaveTypeId' => $r->newLeaveTypeId,
            'adjustmentDays' => $r->adjustmentDays,
            'reason'         => $r->reason,
            'adjustedBy'     => $r->adjustedBy ?? $uid,
            'updated_at'     => now(),
        ];

        $update = array_filter($update, fn($v) => !is_null($v));

        DB::table('new_leave_adjustments')
            ->where('id', $id)
            ->where('status', 'pending')
            ->update($update);

        return new NewLeaveAdjustmentResource(NewLeaveAdjustment::findOrFail($id));
    }


    public function destroy($id)
    {
      $row = NewLeaveAdjustment::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);

      $row->delete();
      return response()->json(['success' => true]);
    }

    public function updateStatus00(Request $r, $id)
    {
        $uid = auth()->id();
        $status = $r->status ?? 'pending';
        $now = now();

        $payload = [
            'status' => $status,
            'appBy' => in_array($status, ['approved','declined'], true) ? $uid : null,
            'updated_at' => $now,
        ];

        DB::table('new_leave_adjustments')->where('id', $id)->update($payload);

        return new NewLeaveAdjustmentResource(NewLeaveAdjustment::findOrFail($id));
    }

    public function updateStatus(Request $r, $id)
{
    $uid    = auth()->id();
    $status = $r->status ?? 'pending';
    $now    = now();

    DB::transaction(function () use ($id, $status, $uid, $now) {

        $adjustment = DB::table('new_leave_adjustments')
            ->lockForUpdate()
            ->find($id);

        if (!$adjustment) {
            abort(404, 'Adjustment not found');
        }

        //  already approved cannot approve again
        if ($adjustment->status === 'approved' && $status === 'approved') {
            abort(422, 'Already approved. Re-approval is not allowed.');
        }

        // approve stock & ledger hit
        if ($adjustment->status !== 'approved' && $status === 'approved') {

            // ===== STOCK =====
            $stock = DB::table('new_leave_stocks')->where([
                'employeeId'     => $adjustment->employeeId,
                'newLeaveYearId' => $adjustment->newLeaveYearId,
                'newLeaveTypeId' => $adjustment->newLeaveTypeId,
            ])->lockForUpdate()->first();

            if (!$stock) {
                DB::table('new_leave_stocks')->insert([
                    'employeeId'     => $adjustment->employeeId,
                    'newLeaveYearId' => $adjustment->newLeaveYearId,
                    'newLeaveTypeId' => $adjustment->newLeaveTypeId,
                    'earned'         => 0,
                    'used'           => 0,
                    'adjusted'       => $adjustment->adjustmentDays,
                    'balance'        => $adjustment->adjustmentDays,
                    'lastUpdated'    => $now->toDateString(),
                    'created_at'     => $now,
                    'updated_at'     => $now,
                ]);
            } else {
                $adjusted = $stock->adjusted + $adjustment->adjustmentDays;
                $balance  = $stock->earned - $stock->used + $adjusted;

                DB::table('new_leave_stocks')->where('id', $stock->id)->update([
                    'adjusted'    => $adjusted,
                    'balance'     => $balance,
                    'lastUpdated' => $now->toDateString(),
                    'updated_at'  => $now,
                ]);
            }

            // ===== LEDGER =====
            DB::table('new_leave_ledgers')->insert([
                'employeeId'     => $adjustment->employeeId,
                'newLeaveYearId' => $adjustment->newLeaveYearId,
                'newLeaveTypeId' => $adjustment->newLeaveTypeId,
                'trxDate'        => $now->toDateString(),
                'trxType'        => 'adjustment',
                'days'           => $adjustment->adjustmentDays,
                'refTable'       => 'new_leave_adjustments',
                'refId'          => $adjustment->id,
                'note'           => $adjustment->reason,
                'crBy'           => $uid,
                'created_at'     => $now,
                'updated_at'     => $now,
            ]);
        }

        // ===== STATUS UPDATE =====
        DB::table('new_leave_adjustments')->where('id', $id)->update([
            'status'     => $status,
            'appBy'      => in_array($status, ['approved','declined'], true) ? $uid : null,
            'updated_at' => $now,
        ]);
    });

    return new NewLeaveAdjustmentResource(
        NewLeaveAdjustment::findOrFail($id)
    );
}


    public function bulkStatus00(Request $r)
    {
        $uid = auth()->id();
        $ids = (array) ($r->ids ?? []);
        $status = $r->status ?? 'pending';
        $now = now();

        if (empty($ids)) return response()->json(['success' => false, 'message' => 'No ids'], 422);

        $payload = [
            'status' => $status,
            'appBy' => in_array($status, ['approved','declined'], true) ? $uid : null,
            'updated_at' => $now,
        ];

        $affected = DB::table('new_leave_adjustments')->whereIn('id', $ids)->update($payload);

        return response()->json(['success' => true, 'affected' => $affected]);
    }


    public function bulkStatus(Request $r)
    {
        $uid    = auth()->id();
        $ids    = (array) ($r->ids ?? []);
        $status = $r->status ?? 'pending';
        $now    = now();

        if (empty($ids)) {
            return response()->json(['success' => false, 'message' => 'No ids'], 422);
        }

        DB::transaction(function () use ($ids, $status, $uid, $now) {

            $alreadyApproved = DB::table('new_leave_adjustments')
                ->whereIn('id', $ids)
                ->where('status', 'approved')
                ->pluck('id');

            // VALIDATION
            if ($status === 'approved' && $alreadyApproved->isNotEmpty()) {
                abort(422, 'Some adjustments are already approved. Bulk re-approval is not allowed.');
            }

            $adjustments = DB::table('new_leave_adjustments')
                ->whereIn('id', $ids)
                ->lockForUpdate()
                ->get();

            foreach ($adjustments as $adj) {

                if ($status !== 'approved') continue;

                // STOCK
                $stock = DB::table('new_leave_stocks')->where([
                    'employeeId'     => $adj->employeeId,
                    'newLeaveYearId' => $adj->newLeaveYearId,
                    'newLeaveTypeId' => $adj->newLeaveTypeId,
                ])->lockForUpdate()->first();

                if (!$stock) {
                    DB::table('new_leave_stocks')->insert([
                        'employeeId'     => $adj->employeeId,
                        'newLeaveYearId' => $adj->newLeaveYearId,
                        'newLeaveTypeId' => $adj->newLeaveTypeId,
                        'earned'         => 0,
                        'used'           => 0,
                        'adjusted'       => $adj->adjustmentDays,
                        'balance'        => $adj->adjustmentDays,
                        'lastUpdated'    => $now->toDateString(),
                        'created_at'     => $now,
                        'updated_at'     => $now,
                    ]);
                } else {
                    $adjusted = $stock->adjusted + $adj->adjustmentDays;
                    $balance  = $stock->earned - $stock->used + $adjusted;

                    DB::table('new_leave_stocks')->where('id', $stock->id)->update([
                        'adjusted'    => $adjusted,
                        'balance'     => $balance,
                        'lastUpdated' => $now->toDateString(),
                        'updated_at'  => $now,
                    ]);
                }

                // LEDGER
                DB::table('new_leave_ledgers')->insert([
                    'employeeId'     => $adj->employeeId,
                    'newLeaveYearId' => $adj->newLeaveYearId,
                    'newLeaveTypeId' => $adj->newLeaveTypeId,
                    'trxDate'        => $now->toDateString(),
                    'trxType'        => 'adjustment',
                    'days'           => $adj->adjustmentDays,
                    'refTable'       => 'new_leave_adjustments',
                    'refId'          => $adj->id,
                    'note'           => $adj->reason,
                    'crBy'           => $uid,
                    'created_at'     => $now,
                    'updated_at'     => $now,
                ]);
            }

            DB::table('new_leave_adjustments')->whereIn('id', $ids)->update([
                'status'     => $status,
                'appBy'      => in_array($status, ['approved','declined'], true) ? $uid : null,
                'updated_at' => $now,
            ]);
        });

        return response()->json(['success' => true]);
    }

}
