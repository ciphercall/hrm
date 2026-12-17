<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Resources\NewAttendanceInfoResource;
use App\Http\Resources\NewAttendanceDetailResource;
use App\Models\NewAttendanceInfo;
use App\Models\NewAttendanceDetail;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
class NewAttendanceController extends Controller
{

    public function indexOld(Request $r)
    {
      $q = NewAttendanceInfo::query();

      if ($r->sectorId) $q->where('sectorId', $r->sectorId);
      if ($r->shiftId)  $q->where('shiftId', $r->shiftId);
      if ($r->status)   $q->where('status', $r->status);

      if ($r->from && $r->to) $q->whereBetween('attDate', [$r->from, $r->to]);
      elseif ($r->attDate)    $q->whereDate('attDate', $r->attDate);

      // details only if asked
      if ($r->withDetails == 1) $q->with('details');

      $limit = (int)($r->limit ?? 50);
      $rows  = $q->latest('id')->paginate($limit);

      return NewAttendanceInfoResource::collection($rows)->additional([
        'meta' => [
          'total' => $rows->total(),
          'current_page' => $rows->currentPage(),
          'last_page' => $rows->lastPage(),
          'per_page' => $rows->perPage(),
        ],
      ]);
    }

    public function index(Request $r)
{
  $q = NewAttendanceInfo::query()
    ->with([
      'sector:id,name',
      'shift:id,shiftName',
      'createdBy:id,name',
      'approvedBy:id,name',

      // ✅ always details (fast + no N+1)
      'details:id,newAttendanceId,sectorId,employeeId,newLeaveTypeId,inTime,outTime,overTime,attendanceType,meditation',
      'details.sector:id,name',
      'details.employee:id,emp_id,first_name,last_name',
      'details.newLeaveType:id,code,leaveName',
    ]);

  if ($r->sectorId) $q->where('sectorId', $r->sectorId);
  if ($r->shiftId)  $q->where('shiftId', $r->shiftId);
  if ($r->status)   $q->where('status', $r->status);

  if ($r->from && $r->to) $q->whereBetween('attDate', [$r->from, $r->to]);
  elseif ($r->attDate)    $q->whereDate('attDate', $r->attDate);

  $limit = (int)($r->limit ?? 50);
  $rows  = $q->latest('id')->paginate($limit);

  return NewAttendanceInfoResource::collection($rows)->additional([
    'meta' => [
      'total' => $rows->total(),
      'current_page' => $rows->currentPage(),
      'last_page' => $rows->lastPage(),
      'per_page' => $rows->perPage(),
    ],
  ]);
    }


    public function store(Request $r)
    {
        DB::beginTransaction();
        try {
        $info = NewAttendanceInfo::create([
            'sectorId'     => $r->sectorId,
            'shiftId'      => $r->shiftId,
            'attDate'      => $r->attDate,
            'presentCount' => (int)($r->presentCount ?? 0),
            'absentCount'  => (int)($r->absentCount ?? 0),
            'leaveCount'   => (int)($r->leaveCount ?? 0),
            'holidayCount' => (int)($r->holidayCount ?? 0),
            'crBy'         => auth()->id() ?? $r->crBy,
            'status'       => $r->status ?? 'pending',
        ]);

        // ✅ bulk insert details if provided (super fast)
        $details = $r->details ?? [];
        if (is_array($details) && count($details)) {
            $now = Carbon::now();
            $rows = array_map(function($d) use ($info, $now) {
            return [
                'newAttendanceId' => $info->id,
                'sectorId'        => $d['sectorId'] ?? $info->sectorId,
                'employeeId'      => $d['employeeId'] ?? null,
                'newLeaveTypeId'  => $d['newLeaveTypeId'] ?? null,
                'inTime'          => $d['inTime'] ?? null,
                'outTime'         => $d['outTime'] ?? null,
                'overTime'        => $d['overTime'] ?? null,
                'attendanceType'  => $d['attendanceType'] ?? null,
                'meditation'      => $d['meditation'] ?? null,
                'created_at'      => $now,
                'updated_at'      => $now,
            ];
            }, $details);

            DB::table('new_attendance_details')->upsert(
            $rows,
            ['newAttendanceId','employeeId'],
            ['sectorId','newLeaveTypeId','inTime','outTime','overTime','attendanceType','meditation','updated_at']
            );
        }

        DB::commit();

        return (new NewAttendanceInfoResource($info->load('details')))
            ->response()
            ->setStatusCode(201);

        } catch (\Illuminate\Database\QueryException $e) {
        DB::rollBack();
        if (($e->errorInfo[0] ?? null) === '23505') {
            return response()->json(['message' => 'Duplicate: sectorId+shiftId+attDate already exists'], 409);
        }
        throw $e;
        }
    }


    public function showOld(Request $r, $id)
    {
      $q = NewAttendanceInfo::query();
      if ($r->withDetails == 1) $q->with('details');

      $row = $q->find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);

      return new NewAttendanceInfoResource($row);
    }

    public function show(Request $r, $id)
{
  $row = NewAttendanceInfo::query()
    ->with([
      'sector:id,name',
      'shift:id,shiftName',
      'createdBy:id,name',
      'approvedBy:id,name',

      // ✅ always details
      'details:id,newAttendanceId,sectorId,employeeId,newLeaveTypeId,inTime,outTime,overTime,attendanceType,meditation',
      'details.sector:id,name',
      'details.employee:id,emp_id,first_name,last_name',
      'details.newLeaveType:id,code,leaveName',
    ])
    ->find($id);

  if (!$row) return response()->json(['message' => 'Not found'], 404);

  return new NewAttendanceInfoResource($row);
    }


    public function update(Request $r, $id)
    {
        $info = NewAttendanceInfo::find($id);
        if (!$info) return response()->json(['message' => 'Not found'], 404);

        $info->update([
        'sectorId'     => $r->sectorId ?? $info->sectorId,
        'shiftId'      => $r->shiftId  ?? $info->shiftId,
        'attDate'      => $r->attDate  ?? $info->attDate,
        'presentCount' => isset($r->presentCount) ? (int)$r->presentCount : $info->presentCount,
        'absentCount'  => isset($r->absentCount)  ? (int)$r->absentCount  : $info->absentCount,
        'leaveCount'   => isset($r->leaveCount)   ? (int)$r->leaveCount   : $info->leaveCount,
        'holidayCount' => isset($r->holidayCount) ? (int)$r->holidayCount : $info->holidayCount,
        'status'       => $r->status ?? $info->status,
        ]);

        return new NewAttendanceInfoResource($info->fresh());
    }

    public function statusUpdate(Request $r, $id)
    {
    $status = strtolower((string)$r->status);
    if (!in_array($status, ['pending','approved','declined'], true)) {
        return response()->json(['message' => 'Invalid status'], 422);
    }

    $now = Carbon::now();

    $ok = NewAttendanceInfo::where('id', $id)->update([
        'status'      => $status,
        'appBy'       => auth()->id() ?? $r->appBy,
        'approved_at' => $status === 'approved' ? $now : null,
        'updated_at'  => $now,
    ]);

    if (!$ok) return response()->json(['message' => 'Not found'], 404);

    return new NewAttendanceInfoResource(NewAttendanceInfo::find($id));
    }

    public function destroy($id)
    {
      $info = NewAttendanceInfo::find($id);
      if (!$info) return response()->json(['message' => 'Not found'], 404);

      $info->delete();
      return response()->json(['success' => true]);
    }

    public function upsertDetails(Request $r, $infoId)
    {
      $info = NewAttendanceInfo::find($infoId);
      if (!$info) return response()->json(['message' => 'Not found'], 404);

      $details = $r->details ?? [];
      if (!is_array($details) || !count($details)) {
        return response()->json(['message' => 'details required'], 422);
      }

      $now = Carbon::now();
      $rows = array_map(function($d) use ($info, $now) {
        return [
          'newAttendanceId' => $info->id,
          'sectorId'        => $d['sectorId'] ?? $info->sectorId,
          'employeeId'      => $d['employeeId'] ?? null,
          'newLeaveTypeId'  => $d['newLeaveTypeId'] ?? null,
          'inTime'          => $d['inTime'] ?? null,
          'outTime'         => $d['outTime'] ?? null,
          'overTime'        => $d['overTime'] ?? null,
          'attendanceType'  => $d['attendanceType'] ?? null,
          'meditation'      => $d['meditation'] ?? null,
          'created_at'      => $now,
          'updated_at'      => $now,
        ];
      }, $details);

      DB::table('new_attendance_details')->upsert(
        $rows,
        ['newAttendanceId','employeeId'],
        ['sectorId','newLeaveTypeId','inTime','outTime','overTime','attendanceType','meditation','updated_at']
      );

      $fresh = $info->load('details');
      return new NewAttendanceInfoResource($fresh);
    }

    public function deleteDetail($detailId)
    {
      $d = NewAttendanceDetail::find($detailId);
      if (!$d) return response()->json(['message' => 'Not found'], 404);

      $d->delete();
      return response()->json(['success' => true]);
    }
}
