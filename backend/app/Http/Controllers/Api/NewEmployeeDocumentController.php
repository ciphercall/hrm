<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\NewEmployeeDocumentRequest;
use App\Http\Resources\NewEmployeeDocumentResource;
use App\Models\NewEmployeeDocument;
use Illuminate\Support\Facades\Storage;
use Illuminate\Database\QueryException;

class NewEmployeeDocumentController extends Controller
{

    public function index(Request $r)
    {
      $q = NewEmployeeDocument::query();

      if ($r->employeeId) $q->where('employeeId', $r->employeeId);
      if ($r->docType)    $q->where('docType', $r->docType);

      if ($r->from && $r->to) $q->whereBetween('issueDate', [$r->from, $r->to]);
      if ($r->expiryFrom && $r->expiryTo) $q->whereBetween('expiryDate', [$r->expiryFrom, $r->expiryTo]);

      $limit = (int)($r->limit ?? 50);
      $rows  = $q->latest('id')->paginate($limit);

      return NewEmployeeDocumentResource::collection($rows)->additional([
        'meta' => [
          'total' => $rows->total(),
          'current_page' => $rows->currentPage(),
          'last_page' => $rows->lastPage(),
          'per_page' => $rows->perPage(),
        ],
      ]);
    }


  public function store(NewEmployeeDocumentRequest $r)
  {
    try {
      $filePath = null;

      if ($r->hasFile('file')) {
        $empId = $r->employeeId ?? 'unknown';
        $type  = $r->docType ?? 'others';
        $filePath = $r->file('file')->store("employee_docs/{$empId}/{$type}", 'public');
      }

      $row = NewEmployeeDocument::create([
        'employeeId' => $r->employeeId,
        'docType'    => $r->docType ?? 'nid',
        'docNo'      => $r->docNo,
        'issueDate'  => $r->issueDate,
        'expiryDate' => $r->expiryDate,
        'filePath'   => $filePath,
      ]);

      return (new NewEmployeeDocumentResource($row))
        ->response()->setStatusCode(201);

    } catch (QueryException $e) {
      // MySQL duplicate unique => 1062
      $errNo = $e->errorInfo[1] ?? null;
      if ($errNo === 1062) {
        return response()->json(['message' => 'Duplicate document (employeeId + docType + docNo)'], 409);
      }
      throw $e;
    }
  }


    public function show($id)
    {
      $row = NewEmployeeDocument::find($id);
      if (!$row) return response()->json(['message' => 'Not found'], 404);

      return new NewEmployeeDocumentResource($row);
    }


    public function update(NewEmployeeDocumentRequest $r, $id)
  {
    $row = NewEmployeeDocument::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $filePath = $row->filePath;

    if ($r->hasFile('file')) {
      // optional: delete old file
      if ($filePath) Storage::disk('public')->delete($filePath);

      $empId = $r->employeeId ?? $row->employeeId ?? 'unknown';
      $type  = $r->docType ?? $row->docType ?? 'others';
      $filePath = $r->file('file')->store("employee_docs/{$empId}/{$type}", 'public');
    }

    $row->update([
      'employeeId' => $r->employeeId ?? $row->employeeId,
      'docType'    => $r->docType ?? $row->docType,
      'docNo'      => $r->docNo ?? $row->docNo,
      'issueDate'  => $r->issueDate ?? $row->issueDate,
      'expiryDate' => $r->expiryDate ?? $row->expiryDate,
      'filePath'   => $filePath,
    ]);

    return new NewEmployeeDocumentResource($row->fresh());
  }

  public function destroy($id)
  {
    $row = NewEmployeeDocument::find($id);
    if (!$row) return response()->json(['message' => 'Not found'], 404);

    $row->delete();
    return response()->json(['success' => true]);
  }
}
