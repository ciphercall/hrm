<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DesignationRequest;
use App\Http\Resources\DesignationResource;
use App\Models\Designation;
use Illuminate\Http\Request;

class DesignationController extends Controller
{
  public function index(Request $request)
  {
    $name = $request->name ?? null;
    $departmentId = $request->departmentId ?? null;
    $facilityType = $request->facilityType ?? null;

    $query = Designation::query();

    // Filter by designation
    if ($name) {
      $query->where('name', 'LIKE', '%' . $name . '%');
    }
    // Filter by departmentId
    if ($departmentId) {
    $query->where('departmentId', $departmentId);
    }
    // Filter by facilityType
    if ($facilityType) {
        $query->orWhere('facilityType', $facilityType);
    }

    // Fetch designations with eager loading of related data
    $designations = $query->latest()->get();

    // Check if any designations found
    if ($designations->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the DesignationResource to transform the data
    $transformedDesignations = DesignationResource::collection($designations);

    // Return designations transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedDesignations
    ], 200);
  }

  public function store(DesignationRequest $request)
  {
    // Validate by name and departmentId
    $exists = Designation::where('name', 'like', '%'. strtolower($request->name). '%')
      ->where('departmentId', $request->departmentId)
      ->exists();

    if ($exists) {
      return response()->json([
        'message' => 'Designation already exists!'
      ], 400);
    }

    $designation = Designation::create([
      'name' => $request->name,
      'leaveCount' => $request->leaveCount,
      'facilityType' => $request->facilityType,
      'description' => $request->description,
      'departmentId' => $request->departmentId,
      'status' => 'approved'
    ]);

    return response()->json([
      'message' => 'Designation created successfully',
      'data' => new DesignationResource($designation),
    ], 200);
  }

  public function show($id)
  {
    $designation = Designation::find($id);
    if (!$designation) {
      return response()->json(['message' => 'Designation not found'], 404);
    }
    return new DesignationResource($designation);
  }

  public function update(DesignationRequest $request, $id)
  {
    $designation = Designation::find($id);
    if (!$designation) {
      return response()->json(['message' => 'Designation not found'], 404);
    }
    $designation->update([
      'name' => $request->name,
      'leaveCount' => $request->leaveCount,
      'facilityType' => $request->facilityType,
      'description' => $request->description,
      'departmentId' => $request->departmentId,
      'status' => $request->status,
    ]);
    return response()->json([
      'message' => 'Designation updated successfully',
      'data' => new DesignationResource($designation),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    // find() returns null for an unknown id; the old code then wrote a property
    // on null and surfaced as an opaque 500 instead of a clear 404.
    $designation = Designation::find($id);
    if (!$designation) {
      return \App\Support\ApiError::notFound('That designation no longer exists. Refresh the list and try again.');
    }
    $designation->status = $request->status;
    $designation->update();
    return response()->json([
      'message' => 'Designation Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $designation = Designation::find($id);
    if (!$designation) {
      return response()->json(['message' => 'Designation not found'], 404);
    }
    $designation->delete();
    return response()->json([
      'message' => 'Designation deleted successfully',
    ], 200);
  }
}