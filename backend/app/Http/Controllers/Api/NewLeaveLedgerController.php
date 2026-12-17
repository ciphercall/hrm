<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewLeaveLedgerRequest;
use App\Http\Resources\NewLeaveLedgerResource;
use App\Models\NewLeaveLedger;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
class NewLeaveLedgerController extends Controller
{

    public function index(Request $r)
  {
    $q = NewLeaveLedger::query();

    if ($r->employeeId)     $q->where('employeeId', $r->employeeId);
    if ($r->newLeaveYearId) $q->where('newLeaveYearId', $r->newLeaveYearId);
    if ($r->newLeaveTypeId) $q->where('newLeaveTypeId', $r->newLeaveTypeId);
    if ($r->trxType)        $q->where('trxType', $r->trxType);

    if ($r->from && $r->to) $q->whereBetween('trxDate', [$r->from, $r->to]);
    elseif ($r->trxDate)    $q->whereDate('trxDate', $r->trxDate);

    if ($r->refTable) $q->where('refTable', $r->refTable);
    if ($r->refId)    $q->where('refId', $r->refId);

    $rows = $q->latest('id')->paginate((int)($r->limit ?? 50));

    return NewLeaveLedgerResource::collection($rows)->additional([
      'meta' => [
        'total' => $rows->total(),
        'current_page' => $rows->currentPage(),
        'last_page' => $rows->lastPage(),
        'per_page' => $rows->perPage(),
      ],
    ]);
  }

  public function store(NewLeaveLedgerRequest $r)
  {
    $row = NewLeaveLedger::create([
      'employeeId'     => $r->employeeId,
      'newLeaveYearId' => $r->newLeaveYearId,
      'newLeaveTypeId' => $r->newLeaveTypeId,
      'trxDate'        => $r->trxDate ?? Carbon::today()->format('Y-m-d'),
      'trxType'        => $r->trxType,
      'days'           => (float)$r->days,
      'refTable'       => $r->refTable,
      'refId'          => $r->refId,
      'note'           => $r->note,
      'crBy'           => auth()->id() ?? $r->crBy,
    ]);

    return (new NewLeaveLedgerResource($row))
      ->response()->setStatusCode(201);
  }

    public function show($id)
    {
      $row = NewLeaveLedger::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);
      return new NewLeaveLedgerResource($row);
    }


    // public function update(NewLeaveLedgerRequest $r, $id)
    // {
    //   $row = NewLeaveLedger::find($id);
    //   if (!$row) return response()->json(['message' => 'Not found'], 404);

    //   $row->update([
    //     'employeeId'     => $r->employeeId ?? $row->employeeId,
    //     'newLeaveYearId' => $r->newLeaveYearId ?? $row->newLeaveYearId,
    //     'newLeaveTypeId' => $r->newLeaveTypeId ?? $row->newLeaveTypeId,
    //     'trxDate'        => $r->trxDate ?? $row->trxDate,
    //     'trxType'        => $r->trxType ?? $row->trxType,
    //     'days'           => isset($r->days) ? (float)$r->days : (float)$row->days,
    //     'refTable'       => $r->refTable ?? $row->refTable,
    //     'refId'          => isset($r->refId) ? (int)$r->refId : $row->refId,
    //     'note'           => $r->note ?? $row->note,
    //   ]);

    //   return new NewLeaveLedgerResource($row->fresh());
    // }


//     public function destroy($id)
//   {
//     $row = NewLeaveLedger::find($id);
//     if (!$row) return response()->json(['message' => 'Not found'], 404);

//     $row->delete();
//     return response()->json(['success' => true]);
//   }

  public function bulkInsert(Request $r)
  {
    $ledgers = $r->ledgers ?? [];
    if (!is_array($ledgers) || !count($ledgers)) {
      return response()->json(['message' => 'ledgers required'], 422);
    }

    $now = Carbon::now();
    $today = Carbon::today()->format('Y-m-d');

    $rows = array_map(function($x) use ($now, $today) {
      return [
        'employeeId'     => $x['employeeId'] ?? null,
        'newLeaveYearId' => $x['newLeaveYearId'] ?? null,
        'newLeaveTypeId' => $x['newLeaveTypeId'] ?? null,
        'trxDate'        => $x['trxDate'] ?? $today,
        'trxType'        => $x['trxType'] ?? 'adjustment',
        'days'           => (float)($x['days'] ?? 0),
        'refTable'       => $x['refTable'] ?? null,
        'refId'          => $x['refId'] ?? null,
        'note'           => $x['note'] ?? null,
        'crBy'           => auth()->id() ?? ($x['crBy'] ?? null),
        'created_at'     => $now,
        'updated_at'     => $now,
        'deleted_at'     => null,
      ];
    }, $ledgers);

    DB::table('new_leave_ledgers')->insert($rows);

    return response()->json(['success' => true, 'count' => count($rows)]);
  }

}