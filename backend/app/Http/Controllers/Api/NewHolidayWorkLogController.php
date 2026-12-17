<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewHolidayWorkLogRequest;
use App\Http\Resources\NewHolidayWorkLogResource;
use App\Models\NewHolidayWorkLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;

class NewHolidayWorkLogController extends Controller
{

    public function index(Request $r)
  {
    $q = NewHolidayWorkLog::query();

    if ($r->employeeId) $q->where('employeeId', $r->employeeId);
    if ($r->holidayId)  $q->where('holidayId', $r->holidayId);
    if ($r->status)     $q->where('status', $r->status);

    if ($r->from && $r->to) $q->whereBetween('workDate', [$r->from, $r->to]);
    elseif ($r->workDate)   $q->whereDate('workDate', $r->workDate);

    $limit = (int)($r->limit ?? 50);
    $rows  = $q->latest('id')->paginate($limit);

    return NewHolidayWorkLogResource::collection($rows)->additional([
      'meta' => [
        'total' => $rows->total(),
        'current_page' => $rows->currentPage(),
        'last_page' => $rows->lastPage(),
        'per_page' => $rows->perPage(),
      ],
    ]);
  }


  public function store(NewHolidayWorkLogRequest $r)
  {
    try {
      $row = NewHolidayWorkLog::create([
        'employeeId'  => $r->employeeId,
        'holidayId'   => $r->holidayId,
        'workDate'    => $r->workDate,
        'hours'       => $r->hours,
        'note'        => $r->note,
        'crBy'        => auth()->id() ?? $r->crBy,
        'status'      => $r->status ?? 'pending',
      ]);

      return (new NewHolidayWorkLogResource($row))
        ->response()->setStatusCode(201);

    } catch (QueryException $e) {
      // MySQL duplicate unique => 1062
      $errNo = $e->errorInfo[1] ?? null;
      if ($errNo === 1062) {
        return response()->json(['message' => 'Duplicate: employeeId+holidayId+workDate already exists'], 409);
      }
      throw $e;
    }
  }


    public function show($id)
    {
      $row = NewHolidayWorkLog::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);
      return new NewHolidayWorkLogResource($row);
    }


    public function update(NewHolidayWorkLogRequest $r, $id)
  {
    $row = NewHolidayWorkLog::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->update([
      'employeeId' => $r->employeeId ?? $row->employeeId,
      'holidayId'  => $r->holidayId  ?? $row->holidayId,
      'workDate'   => $r->workDate   ?? $row->workDate,
      'hours'      => isset($r->hours) ? $r->hours : $row->hours,
      'note'       => $r->note ?? $row->note,
      'status'     => $r->status ?? $row->status,
    ]);

    return new NewHolidayWorkLogResource($row->fresh());
  }


  public function statusUpdate(Request $r, $id)
  {
    $status = strtolower((string)$r->status);
    if (!in_array($status, ['pending','approved','declined'], true)) {
      return response()->json(['message' => 'Invalid status'], 422);
    }

    $now = Carbon::now();

    $ok = NewHolidayWorkLog::where('id', $id)->update([
      'status'      => $status,
      'appBy'       => auth()->id() ?? $r->appBy,
      'approved_at' => $status === 'approved' ? $now : null,
      'updated_at'  => $now,
    ]);

    if (!$ok) return response()->json(['message' => 'Not found'], 404);

    return new NewHolidayWorkLogResource(NewHolidayWorkLog::find($id));
  }

  public function destroy($id)
  {
    $row = NewHolidayWorkLog::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->delete();
    return response()->json(['success' => true]);
  }

  public function bulkUpsert(Request $r)
  {
    $logs = $r->logs ?? [];
    if (!is_array($logs) || !count($logs)) {
      return response()->json(['message' => 'logs required'], 422);
    }

    $now = Carbon::now();
    $rows = array_map(function($x) use ($now) {
      return [
        'employeeId'  => $x['employeeId'] ?? null,
        'holidayId'   => $x['holidayId'] ?? null,
        'workDate'    => $x['workDate'] ?? null,
        'hours'       => $x['hours'] ?? null,
        'note'        => $x['note'] ?? null,
        'crBy'        => auth()->id() ?? ($x['crBy'] ?? null),
        'appBy'       => null,
        'status'      => $x['status'] ?? 'pending',
        'approved_at' => null,
        'created_at'  => $now,
        'updated_at'  => $now,
      ];
    }, $logs);

    DB::table('new_holiday_work_logs')->upsert(
      $rows,
      ['employeeId','holidayId','workDate'],
      ['hours','note','status','updated_at']
    );

    return response()->json(['success' => true, 'count' => count($rows)]);
  }


}