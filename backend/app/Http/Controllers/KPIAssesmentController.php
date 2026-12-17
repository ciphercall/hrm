<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Resources\KPIAssesmentResource;
use App\Models\KPIAssesment;
use Illuminate\Http\Request;

class KPIAssesmentController extends Controller
{
    // public function index00()
    // {
    //     $data = KPIAssesment::latest()->get();
    //     if($data->isEmpty()){
    //         return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    //     }
    //     return KPIAssesmentResource::collection($data);
    // }

    public function index(Request $request)
{
    $name = $request->name ?? null;
    $sectorId = $request->sectorId ?? null;
    $departmentId = $request->departmentId ?? null;
    $month = $request->month ?? null;
    $assessmentFor = $request->assessmentFor ?? null;
    $weeklyOrMonthly = $request->weeklyOrMonthly ?? null;
    $status = $request->status ?? null;
    $totalMark = $request->totalMark ?? null;

    $query = KPIAssesment::query();

    // Filter by Name
    // if ($name) {
    //     $query->where('name', 'ILIKE', '%' . $name . '%');
    // }

    if ($name)    $query->where('id', $name);

    // Filter by Sector
    if ($sectorId) {
        $query->where('sectorId', $sectorId);
    }

    // Filter by Department
    if ($departmentId) {
        $query->where('departmentId', $departmentId);
    }

    // Filter by Month
    if ($month) {
        $query->where('month', $month);
    }

    // Filter by Assessment For
    if ($assessmentFor) {
        $query->where('assessmentFor', $assessmentFor);
    }

     // Filter by weeklyOrMonthly
     if ($weeklyOrMonthly) {
        $query->where('weeklyOrMonthly', $weeklyOrMonthly);
    }

    // Filter by Status
    if ($status) {
        $query->where('status', $status);
    }

    // Filter by Total Mark
    if ($totalMark !== null && $totalMark !== '') {
        $query->where('totalMark', $totalMark);
    }

    $data = $query->latest()->get();

    if ($data->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    return KPIAssesmentResource::collection($data);
}


    public function store(Request $request)
    {
        /*
        |-------------------------------------------------------------------------
        | Validation
        |--------------------------------------------------------------------------
        */

        $weeklyOrMonthly = strtolower(trim($request->weeklyOrMonthly));

        /*
        |--------------------------------------------------------------------------
        | MONTHLY
        | Same Sector + Department + Assessment For + Month
        | Only 1 Monthly assessment allowed
        |--------------------------------------------------------------------------
        */

        if ($weeklyOrMonthly === 'monthly') {

            $exists = KPIAssesment::where('sectorId', $request->sectorId)
                ->where('departmentId', $request->departmentId)
                ->where('assessmentFor', $request->assessmentFor)
                ->where('weeklyOrMonthly', 'Monthly')
                ->where('month', $request->month)
                ->exists();

            if ($exists) {
                return response()->json([
                    'message' => 'Monthly KPI Assessment already exists for this Sector, Department, Assessment For and Month.',
                ], 422);
            }
        }

        /*
        |--------------------------------------------------------------------------
        | WEEKLY
        | Same Sector + Department + Assessment For + Month
        | Maximum 4 Weekly assessments allowed
        |--------------------------------------------------------------------------
        */

        if ($weeklyOrMonthly === 'weekly') {

            $weeklyCount = KPIAssesment::where('sectorId', $request->sectorId)
                ->where('departmentId', $request->departmentId)
                ->where('assessmentFor', $request->assessmentFor)
                ->where('weeklyOrMonthly', 'Weekly')
                ->where('month', $request->month)
                ->count();

            if ($weeklyCount >= 4) {
                return response()->json([
                    'message' => 'Maximum 4 Weekly KPI Assessments are allowed for this Sector, Department, Assessment For and Month.',
                ], 422);
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Store Data
        |--------------------------------------------------------------------------
        */

        $data = new KPIAssesment();
        $data->name = $request->name;
        $data->assessmentFor = $request->assessmentFor;
        $data->totalMark = $request->totalMark;
        $data->sectorId = $request->sectorId;
        $data->departmentId = $request->departmentId;
        $data->weeklyOrMonthly = $request->weeklyOrMonthly;
        $data->month = $request->month;
        $data->save();
        return response()->json([
           'message' => 'Data Store Successfully!',
            'data' => new KPIAssesmentResource($data)
        ]);
    }


    public function show($id)
    {
        $data = KPIAssesment::find($id);
        if (!$data) {
            return response()->json(['message' => 'Data not found'], 404);
        }
        return response()->json([
            'data' => new KPIAssesmentResource($data)
        ]);
    }


    public function update(Request $request, $id)
    {
        $data = KPIAssesment::find($id);
        if (!$data) {
            return response()->json(['message' => 'Data not found'], 404);
        }
        $data->name = $request->name;
        $data->assessmentFor = $request->assessmentFor;
        $data->totalMark = $request->totalMark;
        $data->sectorId = $request->sectorId;
        $data->departmentId = $request->departmentId;
        $data->weeklyOrMonthly = $request->weeklyOrMonthly;
        $data->month = $request->month;
        $data->update();
        return response()->json([
            'message' => 'Data Update Successfully!',
            'data' => new KPIAssesmentResource($data)
        ]);
    }


    public function destroy($id)
    {
        $data = KPIAssesment::find($id);
        if (!$data) {
            return response()->json(['message' => 'Data not found'], 404);
        }
        $data->delete();
        return response()->json([
            'message' => 'Data Deleted Successfully!',
        ]);
    }
}
