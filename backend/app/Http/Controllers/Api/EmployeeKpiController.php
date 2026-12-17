<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeKpiRequest;
use App\Http\Resources\EmployeeKpiResource;
use App\Models\EmployeeKpi;
use Illuminate\Http\Request;


class EmployeeKpiController extends Controller
{

    public function index(Request $request)
    {


      $oneYearAgo = now()->subYear()->format('Y-m-d');
      $today = today()->format('Y-m-d');

      $employeeId = $request->employeeId ?? null;
      $sectorId = $request->sectorId ?? null;
      $kpiPerson = $request->kpiPerson ?? null;

      $startDate = $request->input('startDate', $oneYearAgo);
      $endDate = $request->input('endDate', $today);



      $status = $request->status ?? null;

      $query = EmployeeKpi::query();

      // Filter by employeeId
      if ($employeeId) {
        $query->where('employeeId', $employeeId);
      }

       // Filter by sectorId
       if ($sectorId) {
        $query->where('sectorId', $sectorId);
      }

       // Filter by kpiPerson
       if ($kpiPerson) {
        $query->where('kpiPerson', $kpiPerson);
      }

      // Filter by selectMonth range
      if ($startDate || $endDate) {
          $query->whereBetween('selectMonth', [$startDate, $endDate]);
      }

      // Filter by status
      if ($status) {
          $query->where('status', $status);
      }

      // Fetch empkpis with eager loading of related data
      if($query){
          $empkpis = $query->latest()->paginate(10);
      }else{
          $empkpis =  EmployeeKpi::latest()->paginate(10);
      }

      // Check if any empkpis found
      if ($empkpis->isEmpty()) {
          return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
      }

      // Use the EmployeeKpiKResource to transform the data
      $transformedEmpKpis = EmployeeKpiResource::collection($empkpis);

      // Return paginated empkpis transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => $transformedEmpKpis
      ], 200);
    }

    public function store(EmployeeKpiRequest $request)
    {
        try {
            $empkpi = new EmployeeKpi();
            $empkpi->fill($request->all());
            $empkpi->workExperienceOfficer = json_encode($request->workExperienceOfficer);
            $empkpi->workExperienceWorker = json_encode($request->workExperienceWorker);
            $empkpi->crBy = auth()->id();
            $empkpi->status = 'pending';
            $empkpi->save();

            return response()->json([
                'message' => 'EmployeeKPI created successfully',
                'data' => new EmployeeKpiResource($empkpi),
            ],200);
        } catch(\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function show($id)
    {
        $empkpi = EmployeeKpi::find($id);
        if (!$empkpi) {
            return response()->json(['message' => 'EmployeeKPI not found'], 404);
        }
        return new EmployeeKpiResource($empkpi);
    }

    public function update(EmployeeKpiRequest $request, $id)
    {
        try {
            $empkpi = EmployeeKpi::find($id);
            if (!$empkpi) {
                return $this->sendError('EmployeeKPI not found.');
            }
            $empkpi->fill($request->all());
            $empkpi->workExperienceOfficer = json_encode($request->workExperienceOfficer);
            $empkpi->workExperienceWorker = json_encode($request->workExperienceWorker);
            $empkpi->save();

            return response()->json([
                'message' => 'EmployeeKPI Updated successfully',
                'data' => new EmployeeKpiResource($empkpi),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request,$id){
        $empkpi = EmployeeKpi::find($id);
        $empkpi->status = $request->status;
        $empkpi->appBy = auth()->id();

        $empkpi->update();
        return response()->json([
            'message' => 'EmployeeKPI Status change successfully',
        ],200);
    }

    public function destroy($id)
    {
        $empkpi = EmployeeKpi::find($id);
        if (!$empkpi) {
            return response()->json(['message' => 'EmployeeKPI not found'], 404);
        }
        $empkpi->delete();
        return response()->json([
            'message' => 'EmployeeKPI deleted successfully',
        ],200);
    }
}
