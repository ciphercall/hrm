<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewLeavePolicyRequest;
use App\Http\Resources\NewLeavePolicyResource;
use App\Models\NewLeavePolicy;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\QueryException;


class NewLeavePolicyController extends Controller
{

    public function index(Request $r)
    {
      $q = NewLeavePolicy::query();

      if ($r->newLeaveTypeId) $q->where('newLeaveTypeId', $r->newLeaveTypeId);
      if ($r->scopeType)      $q->where('scopeType', $r->scopeType);
      if ($r->companyId)      $q->where('companyId', $r->companyId);

      if ($r->sectorId)       $q->where('sectorId', $r->sectorId);
      if ($r->departmentId)   $q->where('departmentId', $r->departmentId);
      if ($r->designationId)  $q->where('designationId', $r->designationId);
      if ($r->employeeId)     $q->where('employeeId', $r->employeeId);

      if ($r->accrualMethod)  $q->where('accrualMethod', $r->accrualMethod);
      if ($r->status)         $q->where('status', $r->status);

      if (isset($r->active))  $q->where('active', (int)$r->active);

      if ($r->onDate) {
        $d = $r->onDate;
        $q->where(function($qq) use ($d){
          $qq->whereNull('effectiveFrom')->orWhere('effectiveFrom', '<=', $d);
        })->where(function($qq) use ($d){
          $qq->whereNull('effectiveTo')->orWhere('effectiveTo', '>=', $d);
        });
      }

      $limit = (int)($r->limit ?? 50);
      $rows  = $q->latest('id')->paginate($limit);

      return NewLeavePolicyResource::collection($rows)->additional([
        'meta' => [
          'total' => $rows->total(),
          'current_page' => $rows->currentPage(),
          'last_page' => $rows->lastPage(),
          'per_page' => $rows->perPage(),
        ],
      ]);
    }


    public function store(NewLeavePolicyRequest $r)
  {
    try {
      $row = NewLeavePolicy::create([
        'newLeaveTypeId' => $r->newLeaveTypeId,
        'scopeType'      => $r->scopeType,
        'sectorId'       => $r->sectorId,
        'designationId'  => $r->designationId,
        'departmentId'   => $r->departmentId,
        'companyId'      => $r->companyId,
        'employeeId'     => $r->employeeId,
        'accrualMethod'  => $r->accrualMethod,
        'monthlyDays'    => $r->monthlyDays,
        'yearlyDays'     => $r->yearlyDays,
        'probationMonths' => (int)($r->probationMonths ?? 0),
        'prorataOnJoin'   => isset($r->prorataOnJoin) ? (bool)$r->prorataOnJoin : true,
        'yearlyProrataAfterProbation' => isset($r->yearlyProrataAfterProbation) ? (bool)$r->yearlyProrataAfterProbation : false,
        'compoffDaysPerHolidayWork' => $r->compoffDaysPerHolidayWork,
        'compoffExpiryDays'         => $r->compoffExpiryDays,
        'active'        => isset($r->active) ? (bool)$r->active : true,
        'effectiveFrom' => $r->effectiveFrom,
        'effectiveTo'   => $r->effectiveTo,
        'monthlyForOfficer'    => $r->monthlyForOfficer,
        'monthlyForWorker'     => $r->monthlyForWorker,
        'monthlyForSupervisor' => $r->monthlyForSupervisor,
        'crBy'   => auth()->id() ?? $r->crBy,
        'status' => $r->status ?? 'pending',
      ]);

      return (new NewLeavePolicyResource($row))
        ->response()->setStatusCode(201);

    } catch (QueryException $e) {
      $errNo = $e->errorInfo[1] ?? null;
      if ($errNo === 1062) {
        return response()->json(['message' => 'Duplicate policy for same scope/type/effectiveFrom'], 409);
      }
      throw $e;
    }
  }


    public function show($id)
    {
      $row = NewLeavePolicy::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);
      return new NewLeavePolicyResource($row);
    }

  public function update(NewLeavePolicyRequest $r, $id)
  {
    $row = NewLeavePolicy::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->update([
      'newLeaveTypeId' => $r->newLeaveTypeId ?? $row->newLeaveTypeId,
      'scopeType'      => $r->scopeType ?? $row->scopeType,
      'sectorId'       => $r->sectorId ?? $row->sectorId,
      'designationId'  => $r->designationId ?? $row->designationId,
      'departmentId'   => $r->departmentId ?? $row->departmentId,
      'companyId'      => $r->companyId ?? $row->companyId,
      'employeeId'     => $r->employeeId ?? $row->employeeId,
      'accrualMethod'  => $r->accrualMethod ?? $row->accrualMethod,
      'monthlyDays'    => isset($r->monthlyDays) ? $r->monthlyDays : $row->monthlyDays,
      'yearlyDays'     => isset($r->yearlyDays)  ? $r->yearlyDays  : $row->yearlyDays,
      'probationMonths' => isset($r->probationMonths) ? (int)$r->probationMonths : $row->probationMonths,
      'prorataOnJoin'   => isset($r->prorataOnJoin) ? (bool)$r->prorataOnJoin : $row->prorataOnJoin,
      'yearlyProrataAfterProbation' => isset($r->yearlyProrataAfterProbation) ? (bool)$r->yearlyProrataAfterProbation : $row->yearlyProrataAfterProbation,
      'compoffDaysPerHolidayWork' => isset($r->compoffDaysPerHolidayWork) ? $r->compoffDaysPerHolidayWork : $row->compoffDaysPerHolidayWork,
      'compoffExpiryDays'         => isset($r->compoffExpiryDays) ? (int)$r->compoffExpiryDays : $row->compoffExpiryDays,
      'active'        => isset($r->active) ? (bool)$r->active : $row->active,
      'effectiveFrom' => $r->effectiveFrom ?? $row->effectiveFrom,
      'effectiveTo'   => $r->effectiveTo ?? $row->effectiveTo,
      'monthlyForOfficer'    => isset($r->monthlyForOfficer) ? $r->monthlyForOfficer : $row->monthlyForOfficer,
      'monthlyForWorker'     => isset($r->monthlyForWorker) ? $r->monthlyForWorker : $row->monthlyForWorker,
      'monthlyForSupervisor' => isset($r->monthlyForSupervisor) ? $r->monthlyForSupervisor : $row->monthlyForSupervisor,
      'status' => $r->status ?? $row->status,
    ]);

    return new NewLeavePolicyResource($row->fresh());
  }

  public function statusUpdate(Request $r, $id)
  {
    $status = strtolower((string)$r->status);
    if (!in_array($status, ['pending','approved','declined'], true)) {
      return response()->json(['message' => 'Invalid status'], 422);
    }

    $ok = NewLeavePolicy::where('id', $id)->update([
      'status'     => $status,
      'appBy'      => auth()->id() ?? $r->appBy,
      'updated_at' => Carbon::now(),
    ]);

    if (!$ok) return response()->json(['message' => 'Not found'], 404);

    return new NewLeavePolicyResource(NewLeavePolicy::find($id));
  }

  public function destroy($id)
  {
    $row = NewLeavePolicy::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);
    $row->delete();
    return response()->json(['success' => true]);
  }


  public function bulkUpsert(Request $r)
  {
    $policies = $r->policies ?? [];
    if (!is_array($policies) || !count($policies)) {
      return response()->json(['message' => 'policies required'], 422);
    }

    $now = Carbon::now();

    $rows = array_map(function($p) use ($now) {
      return [
        'newLeaveTypeId' => $p['newLeaveTypeId'] ?? null,
        'scopeType'      => $p['scopeType'] ?? 'global',
        'sectorId'       => $p['sectorId'] ?? null,
        'designationId'  => $p['designationId'] ?? null,
        'departmentId'   => $p['departmentId'] ?? null,
        'companyId'      => $p['companyId'] ?? null,
        'employeeId'     => $p['employeeId'] ?? null,
        'accrualMethod'  => $p['accrualMethod'] ?? 'monthly',
        'monthlyDays'    => $p['monthlyDays'] ?? null,
        'yearlyDays'     => $p['yearlyDays'] ?? null,
        'probationMonths'=> (int)($p['probationMonths'] ?? 0),
        'prorataOnJoin'  => isset($p['prorataOnJoin']) ? (int)$p['prorataOnJoin'] : 1,
        'yearlyProrataAfterProbation' => isset($p['yearlyProrataAfterProbation']) ? (int)$p['yearlyProrataAfterProbation'] : 0,
        'compoffDaysPerHolidayWork' => $p['compoffDaysPerHolidayWork'] ?? null,
        'compoffExpiryDays' => $p['compoffExpiryDays'] ?? null,
        'active'        => isset($p['active']) ? (int)$p['active'] : 1,
        'effectiveFrom' => $p['effectiveFrom'] ?? null,
        'effectiveTo'   => $p['effectiveTo'] ?? null,
        'monthlyForOfficer'    => $p['monthlyForOfficer'] ?? null,
        'monthlyForWorker'     => $p['monthlyForWorker'] ?? null,
        'monthlyForSupervisor' => $p['monthlyForSupervisor'] ?? null,
        'crBy'          => auth()->id() ?? ($p['crBy'] ?? null),
        'appBy'         => null,
        'status'        => $p['status'] ?? 'pending',
        'created_at'    => $now,
        'updated_at'    => $now,
        'deleted_at'    => null,
      ];
    }, $policies);

    DB::table('new_leave_policies')->upsert(
      $rows,
      ['newLeaveTypeId','scopeType','sectorId','designationId','departmentId','employeeId','effectiveFrom'],
      ['accrualMethod','monthlyDays','yearlyDays','probationMonths','prorataOnJoin','yearly_prorataAfterProbation',
       'compoffDaysPerHolidayWork','compoffExpiryDays','active','effectiveTo',
       'monthlyForOfficer','monthlyForWorker','monthlyForSupervisor','status','updated_at']
    );

    return response()->json(['success' => true, 'count' => count($rows)]);
  }


}