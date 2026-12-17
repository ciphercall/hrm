<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewAttendanceLogRequest;
use App\Http\Resources\NewAttendanceLogResource;
use App\Models\NewAttendanceLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;

class NewAttendanceLogController extends Controller
{

    public function index(Request $r)
   {
        $q = NewAttendanceLog::query();

        if ($r->employeeId) $q->where('employeeId', $r->employeeId);
        if ($r->source)     $q->where('source', $r->source);

        // date range
        if ($r->from && $r->to) {
        $q->whereBetween('logTime', [$r->from, $r->to]);
        } elseif ($r->date) {
        $q->whereDate('logTime', $r->date);
        }

        $limit = (int)($r->limit ?? 100);
        $rows  = $q->latest('id')->paginate($limit);

        return NewAttendanceLogResource::collection($rows)->additional([
        'meta' => [
            'total' => $rows->total(),
            'current_page' => $rows->currentPage(),
            'last_page' => $rows->lastPage(),
            'per_page' => $rows->perPage(),
        ],
        ]);
    }


    public function store(NewAttendanceLogRequest $r)
    {
      try {
        $row = NewAttendanceLog::create([
          'employeeId' => $r->employeeId,
          'logTime'    => $r->logTime,
          'deviceId'   => $r->deviceId,
          'source'     => $r->source ?? 'biometric',
        ]);

        return (new NewAttendanceLogResource($row))
          ->response()->setStatusCode(201);

      } catch (QueryException $e) {
        $errNo = $e->errorInfo[1] ?? null;
        if ($errNo === 1062) {
          return response()->json(['message' => 'Duplicate log'], 409);
        }
        throw $e;
      }
    }


    public function show($id)
  {
    $row = NewAttendanceLog::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);
    return new NewAttendanceLogResource($row);
  }

    public function bulkStore(Request $r)
    {
      $logs = $r->logs ?? [];
      if (!is_array($logs) || !count($logs)) {
        return response()->json(['message' => 'logs required'], 422);
      }

      $now = Carbon::now();

      $rows = array_map(function ($x) use ($now) {
        return [
          'employeeId' => $x['employeeId'] ?? null,
          'logTime'    => $x['logTime'] ?? null,
          'deviceId'   => $x['deviceId'] ?? null,
          'source'     => $x['source'] ?? 'biometric',
          'created_at' => $now,
          'updated_at' => $now,
        ];
      }, $logs);

      DB::table('new_attendance_logs')->upsert(
        $rows,
        ['employeeId','logTime','deviceId','source'],
        ['updated_at']
      );

      return response()->json(['success' => true, 'count' => count($rows)]);
    }

    public function destroy($id)
    {
      $row  = NewAttendanceLog::find($id);
      if (!$row ) return response()->json(['message' => 'Not found'], 404);

      $row ->delete();
      return response()->json(['success' => true]);
    }

  // ✅ ultra-fast purge old logs (optional)
  public function purge(Request $r)
  {
    $before = $r->before; // e.g. 2025-01-01 00:00:00
    if (!$before) return response()->json(['message' => 'before required'], 422);

    $deleted = DB::table('new_attendance_logs')
      ->where('logTime', '<', $before)
      ->delete();

    return response()->json(['success' => true, 'deleted' => $deleted]);
  }
}