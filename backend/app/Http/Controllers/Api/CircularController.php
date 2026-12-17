<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CircularRequest;
use App\Http\Resources\CircularResource;
use App\Models\Circular;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CircularController extends Controller
{
    public function index(Request $request)
    {
      $oneYearAgo = now()->subYear()->format('Y-m-d');
      $today = today()->format('Y-m-d');

      $cId = $request->cId ?? null;
      $cName = $request->cName ?? null;
      $departmentId = $request->departmentId ?? null;


      $startDate = $request->input('startDate', $oneYearAgo);
      $endDate = $request->input('endDate', $today);

      $status = $request->status ?? null;
      $limit = $request->input('limit', 100);


      $query = Circular::query();

      // Filter by cId

      if ($cId) {
        $query->where('cId', 'LIKE', '%' . $cId . '%');
    }
      // Filter by cName

      if ($cName) {
        $query->orWhere('cName', 'LIKE', '%' . $cName . '%');
    }


      // Filter by departmentId
      if ($departmentId) {
        $query->orWhere('departmentId', $departmentId);
      }

      // Filter by postDate range
      if ($startDate && $endDate) {
          $query->whereBetween('postDate', [$startDate, $endDate]);
      }

      // Filter by status
      if ($status) {
          $query->where('status', $status);
      }

      //$circulars = $query->latest()->get();
      $circulars = $query->latest()
      ->paginate($limit);


      // Check if any circulars found
    //   if ($circulars->isEmpty()) {
    //       return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    //   }

      // Return paginated circulars transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => CircularResource::collection($circulars),
        'meta' => [
            'current_page' => $circulars->currentPage(),
            'last_page'    => $circulars->lastPage(),
            'per_page'     => $circulars->perPage(),
            'total'        => $circulars->total(),
        ]
      ], 200);
    }


    public function store(CircularRequest $request)
    {

        $lastCircular = DB::table('circulars')->latest('id')->first();

        if ($lastCircular) {
            $nextId = $lastCircular->id + 1;
        } else {
            $nextId = 1;
        }

        $circular = Circular::create([
            'cId' => 'cir-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
            'cName' => $request->cName,
            'campaignType' => $request->campaignType,
            'departmentId' => $request->departmentId,
            'designationId' => $request->designationId,
            'education' => $request->education,
            'qualification' => $request->qualification,
            'age' => $request->age,
            'jobType' => $request->jobType,
            'experience' => $request->experience,
            'salaryRange' => $request->salaryRange,
            'vacancy' => $request->vacancy,
            'postDate' => $request->postDate,
            'lastDate' => $request->lastDate,
            'circularAssignBy' => $request->circularAssignBy,
            'crBy' => auth()->id(),
            'description' => $request->description,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Circular created successfully',
            'data' => new CircularResource($circular),
        ],200);
    }


    public function show($id)
    {
        $circular = Circular::find($id);
        if (!$circular) {
            return response()->json(['message' => 'Circular not found'], 404);
        }
        return new CircularResource($circular);
    }


    public function update(CircularRequest $request, $id)
    {
        $circular = Circular::find($id);
        if (!$circular) {
            return response()->json(['message' => 'Circular not found'], 404);
        }
        $circular->update([
            'cName' => $request->cName,
            'campaignType' => $request->campaignType,
            'departmentId' => $request->departmentId,
            'designationId' => $request->designationId,
            'education' => $request->education,
            'qualification' => $request->qualification,
            'age' => $request->age,
            'jobType' => $request->jobType,
            'experience' => $request->experience,
            'salaryRange' => $request->salaryRange,
            'vacancy' => $request->vacancy,
            'postDate' => $request->postDate,
            'lastDate' => $request->lastDate,
            'circularAssignBy' => $request->circularAssignBy,
            'description' => $request->description,
            'status' => $request->status,
        ]);

        return response()->json([
            'message' => 'Circular updated successfully',
            'data' => new CircularResource($circular),
        ],200);
    }

    public function statusUpdate(Request $request,$id){
        $circular = Circular::find($id);
        $circular->status = $request->status;
        $circular->update();
        return response()->json([
            'message' => 'Circular Status change successfully',
        ],200);
    }

    public function destroy($id)
    {
        $circular = Circular::find($id);
        if (!$circular) {
            return response()->json(['message' => 'Circular not found'], 404);
        }

        $circular->delete();
        return response()->json([
            'message' => 'Circular deleted successfully',
        ],200);
    }

    public function getAllDetails($id){
        $circular = Circular::with('candidate','candidate.interviewer')->find($id);
        return response()->json([
            'message' => 'Get Details Successfully!',
            'data' => $circular,
        ],200);
    }
}