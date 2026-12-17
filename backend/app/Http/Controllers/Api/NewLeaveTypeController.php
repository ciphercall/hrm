<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewLeaveTypeRequest;
use App\Http\Resources\NewLeaveTypeResource;
use App\Models\NewLeaveType;
use Carbon\Carbon;
use Illuminate\Database\QueryException;

class NewLeaveTypeController extends Controller
{

    public function index(Request $r)
  {
    $q = NewLeaveType::query();

    if ($r->companyId) $q->where('companyId', $r->companyId);
    if ($r->status)    $q->where('status', $r->status);

    // quick search (optional)
    if ($r->q) {
      $term = $r->q;
      $q->where(function($qq) use ($term){
        $qq->where('code', 'like', "%{$term}%")
           ->orWhere('leaveName', 'like', "%{$term}%");
      });
    }

    $limit = (int)($r->limit ?? 50);
    $rows  = $q->latest('id')->paginate($limit);

    return NewLeaveTypeResource::collection($rows)->additional([
      'meta' => [
        'total' => $rows->total(),
        'current_page' => $rows->currentPage(),
        'last_page' => $rows->lastPage(),
        'per_page' => $rows->perPage(),
      ],
    ]);
  }


  public function store(NewLeaveTypeRequest $r)
  {
    try {
      $row = NewLeaveType::create([
        'companyId'     => $r->companyId,
        'code'          => $r->code,
        'leaveName'     => $r->leaveName,
        'isPaid'        => isset($r->isPaid) ? (bool)$r->isPaid : true,
        'resetYearly'   => isset($r->resetYearly) ? (bool)$r->resetYearly : true,
        'allowNegative' => isset($r->allowNegative) ? (bool)$r->allowNegative : false,
        'description'   => $r->description,
        'crBy'          => auth()->id() ?? $r->crBy,
        'status'        => $r->status ?? 'pending',
      ]);

      return (new NewLeaveTypeResource($row))
        ->response()->setStatusCode(201);

    } catch (QueryException $e) {
      $errNo = $e->errorInfo[1] ?? null;
      if ($errNo === 1062) {
        return response()->json(['message' => 'Duplicate code already exists'], 409);
      }
      throw $e;
    }
  }


    public function show($id)
    {
      $row = NewLeaveType::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);
      return new NewLeaveTypeResource($row);
    }


    public function update(NewLeaveTypeRequest $r, $id)
    {
      $row = NewLeaveType::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);

      $row->update([
        'companyId'     => $r->companyId ?? $row->companyId,
        'code'          => $r->code ?? $row->code,
        'leaveName'     => $r->leaveName ?? $row->leaveName,
        'isPaid'        => isset($r->isPaid) ? (bool)$r->isPaid : $row->isPaid,
        'resetYearly'   => isset($r->resetYearly) ? (bool)$r->resetYearly : $row->resetYearly,
        'allowNegative' => isset($r->allowNegative) ? (bool)$r->allowNegative : $row->allowNegative,
        'description'   => $r->description ?? $row->description,
        'status'        => $r->status ?? $row->status,
      ]);

      return new NewLeaveTypeResource($row->fresh());
    }


    public function statusUpdate(Request $r, $id)
  {
    $status = strtolower((string)$r->status);
    if (!in_array($status, ['pending','approved','declined'], true)) {
      return response()->json(['message' => 'Invalid status'], 422);
    }

    $ok = NewLeaveType::where('id', $id)->update([
      'status'     => $status,
      'appBy'      => auth()->id() ?? $r->appBy,
      'updated_at' => Carbon::now(),
    ]);

    if (!$ok) return response()->json(['message' => 'Not found'], 404);

    return new NewLeaveTypeResource(NewLeaveType::find($id));
  }


  public function destroy($id)
  {
    $row = NewLeaveType::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->delete();
    return response()->json(['success' => true]);
  }
}