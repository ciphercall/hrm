<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewLeaveYearRequest;
use App\Http\Resources\NewLeaveYearResource;
use App\Models\NewLeaveYear;
use Carbon\Carbon;
use Illuminate\Database\QueryException;

class NewLeaveYearController extends Controller
{

    public function index(Request $r)
  {
    $q = NewLeaveYear::query();

    if ($r->companyId) $q->where('companyId', $r->companyId);
    if ($r->year)      $q->where('year', (int)$r->year);
    if ($r->status)    $q->where('status', $r->status);

    if ($r->from && $r->to) $q->whereBetween('startDate', [$r->from, $r->to]);

    $rows = $q->latest('id')->paginate((int)($r->limit ?? 50));

    return NewLeaveYearResource::collection($rows)->additional([
      'meta' => [
        'total' => $rows->total(),
        'current_page' => $rows->currentPage(),
        'last_page' => $rows->lastPage(),
        'per_page' => $rows->perPage(),
      ],
    ]);
  }

  public function store(NewLeaveYearRequest $r)
  {
    try {
      $row = NewLeaveYear::create([
        'companyId'  => $r->companyId,
        'year'       => (int)$r->year,
        'startDate'  => $r->startDate,
        'endDate'    => $r->endDate,
        'crBy'       => auth()->id() ?? $r->crBy,
        'status'     => $r->status ?? 'open',
      ]);

      return (new NewLeaveYearResource($row))
        ->response()->setStatusCode(201);

    } catch (QueryException $e) {
      $errNo = $e->errorInfo[1] ?? null;
      if ($errNo === 1062) {
        return response()->json(['message' => 'Duplicate year already exists'], 409);
      }
      throw $e;
    }
  }


    public function show($id)
    {
      $row = NewLeaveYear::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);
      return new NewLeaveYearResource($row);
    }

    public function update(NewLeaveYearRequest $r, $id)
  {
    $row = NewLeaveYear::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->update([
      'companyId' => $r->companyId ?? $row->companyId,
      'year'      => isset($r->year) ? (int)$r->year : $row->year,
      'startDate' => $r->startDate ?? $row->startDate,
      'endDate'   => $r->endDate ?? $row->endDate,
      'status'    => $r->status ?? $row->status,
    ]);

    return new NewLeaveYearResource($row->fresh());
  }

  public function statusUpdate(Request $r, $id)
  {
    $status = strtolower((string)$r->status);
    if (!in_array($status, ['open','closed'], true)) {
      return response()->json(['message' => 'Invalid status'], 422);
    }

    $ok = NewLeaveYear::where('id', $id)->update([
      'status'     => $status,
      'appBy'      => auth()->id() ?? $r->appBy,
      'updated_at' => Carbon::now(),
    ]);

    if (!$ok) return response()->json(['message' => 'Not found'], 404);

    return new NewLeaveYearResource(NewLeaveYear::find($id));
  }

  public function destroy($id)
  {
    $row = NewLeaveYear::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->delete();
    return response()->json(['success' => true]);
  }
}
