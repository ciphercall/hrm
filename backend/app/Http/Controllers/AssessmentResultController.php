<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Resources\AssessmentResultResource;
use App\Models\AssessmentResult;
use App\Models\Employee;
use App\Models\KPIAssesment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use PhpParser\Node\Stmt\TryCatch;

class AssessmentResultController extends Controller
{

  public function indexOld()
  {
    $data = AssessmentResult::latest()->get();
    if ($data->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }
    return AssessmentResultResource::collection($data);
  }

  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');


    $sectorId = $request->sectorId ?? null;
    $departmentId = $request->departmentId ?? null;
    $assessmentId = $request->assessmentId ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;
    $limit = $request->input('limit', 100);


    $query = AssessmentResult::query();

    // Filter by sectorId
    if ($sectorId) {
      $query->where('sectorId', $sectorId);
    }


    // Filter by departmentId
    if ($departmentId) {
      $query->where('departmentId', $departmentId);
    }

    // Filter by assessmentId
    if ($assessmentId) {
        $query->where('assessmentId', $assessmentId);
      }


    // Filter by date range
    if ($startDate && $endDate) {
        $query->whereBetween('date', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
        $query->where('status', $status);
    }

    $data = $query->latest()
    ->paginate($limit);

    // Return paginated data transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => AssessmentResultResource::collection($data),
      'meta' => [
          'current_page' => $data->currentPage(),
          'last_page'    => $data->lastPage(),
          'per_page'     => $data->perPage(),
          'total'        => $data->total(),
      ]
    ], 200);
  }

  public function sortByMonth(Request $request)
  {
    $sectorId = $request->sectorId;
    $assessments = AssessmentResult::where('sectorId', $sectorId)->get();

    $sortedAssessments = [];
    $totalsByEmployeeId = [];
    $startDate = Carbon::now()->startOfMonth();
    $endDate = Carbon::now()->endOfMonth();
    foreach ($assessments as $assessment) {
      $sector = $assessment->sectorId;
      $sectorName = $assessment->sector->name;
      $date = $assessment->date;
      $assessmentDate = Carbon::createFromFormat('Y-m-d', $date);
      if ($assessmentDate->between($startDate, $endDate)) {
        $jsonData = $assessment->details;
        $data = json_decode($jsonData, true);
        foreach ($data as $item) {
          $employeeId = $item['EmployeeId'];
          $employeeName = $item['Employee'];
          $total = intval($item['Total']);

          if (!isset($totalsByEmployeeId[$employeeId])) {
            $totalsByEmployeeId[$employeeId] = 0;
          }
          $totalsByEmployeeId[$employeeId] += $total;
        }
        $collection = collect($data);
        $sortedCollection = $collection->sortByDesc('Total');
        $sortedArray = $sortedCollection->values()->all();
        $sortedAssessments[] = [
          'sector' => $sector,
          'sectorName' => $sectorName,
          'departmentId' => $assessment->departmentId,
          'departmentName' => $assessment->department?->name,
          'date' => $date,
          'data' => $sortedArray
        ];
      }
    }
    $totalsData = [];
    foreach ($totalsByEmployeeId as $employeeId => $total) {
      $totalsData[] = [
        'EmployeeId' => $employeeId,
        'EmployeeName' => $employeeName,
        'Total' => $total,
      ];
    }
    usort($totalsData, function ($a, $b) {
      return $b['Total'] - $a['Total'];
    });
    return response()->json([
      'message' => 'Data retrieved successfully!',
      'assessmentResult' => $sortedAssessments,
      'totalsByEmployeeId' => $totalsData,
    ]);
  }

  public function sort()
  {
    $assessments = AssessmentResult::all();
    $sortedAssessments = [];
    foreach ($assessments as $assessment) {
      $sector = $assessment->sectorId;
      $sectorName = $assessment->sector->name;
      $date = $assessment->date;
      $jsonData = $assessment->details;
      $data = json_decode($jsonData, true);
      $collection = collect($data);
      $sortedCollection = $collection->sortByDesc('Total');
      $sortedArray = $sortedCollection->values()->all();
      $sortedAssessments[] = [
        'sector' => $sector,
        'sectorName' => $sectorName,
        'departmentId' => $assessment->departmentId,
        'departmentName' => $assessment->department?->name,
        'date' => $date,
        'data' => $sortedArray
      ];
    }
    return response()->json([
      'message' => 'Data retrieved successfully!',
      'assessmentResult' => $sortedAssessments
    ]);
  }


  public function store(Request $request)
  {
    $data = new AssessmentResult();
    $data->assesedBy = auth()->id();
    $data->date = $request->date;
    $data->sectorId = $request->sectorId;
    $data->departmentId = $request->departmentId;
    $data->assessmentId = $request->assessmentId;
    $data->weeklyOrMonthly = $request->weeklyOrMonthly;
    $data->details = json_encode($request->details);
    $data->save();
    return response()->json([
      'message' => 'Data Store Successfully!',
      'data' => new AssessmentResultResource($data)
    ]);
  }

  public function show($id)
  {
    $data = AssessmentResult::find($id);
    if (!$data) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    return response()->json([
      'data' => new AssessmentResultResource($data)
    ]);
  }



  public function update(Request $request, $id)
  {
    $data = AssessmentResult::find($id);
    if (!$data) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    $data->date = $request->date;
    $data->sectorId = $request->sectorId;
    $data->departmentId = $request->departmentId;
    $data->assessmentId = $request->assessmentId;
    $data->weeklyOrMonthly = $request->weeklyOrMonthly;
    $data->details = json_encode($request->details);
    $data->status = 'pending';
    $data->update();
    return response()->json([
      'message' => 'Data Update Successfully!',
      'data' => new AssessmentResultResource($data)
    ]);
  }

  public function updateStatus(Request $request, $id)
  {
    try {
      $assessmentResult = AssessmentResult::findOrFail($id);

      $assessmentResult->status = $request->status;

      if (strtolower($request->status) == 'approved') {
        $kpiAssessment = KPIAssesment::findOrFail($assessmentResult->assessmentId);
        $kpiAssessment->status = 'closed';
        $kpiAssessment->save();
      }

      $assessmentResult->save();

      return response()->json([
        'message' => 'Status updated successfully',
        'status' => $assessmentResult->status
      ], 200);
    } catch (\Exception $e) {
      // Return error response
      return response()->json(['message' => 'An error occurred while updating the status'], 500);
    }
  }

  public function destroy($id)
  {
    $data = AssessmentResult::find($id);
    if (!$data) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    $data->delete();
    return response()->json([
      'message' => 'Data Deleted Successfully!',
    ]);
  }

  public function assessmentPercentageBySector(Request $request)
  {
    try {
      $now = now()->format('Y-m-d');
      $sectorId = $request->sectorId;
      $month = $request->month ?? Carbon::parse(now())->format('Y-m-d');

      $short = $request->short ?? false;

      // Ensure $month is a valid Carbon instance
      $month = Carbon::parse($month);

      // Calculate start and end of the month
      $startOfMonth = $month->startOfMonth()->format('Y-m-d');
      $endOfMonth = $month->endOfMonth()->format('Y-m-d');

      // Query all the assessment results of the current month
      $query = AssessmentResult::with(['assesment'])
      ->where('date', '>=', $startOfMonth)
      ->where('date', '<=', $endOfMonth)
      ->where('sectorId', $sectorId)
      ->where('status', 'approved');

      // $sql = $query->toSql();
      // $bindings = $query->getBindings();
      $assessmentResults = $query->get();

      // Create a map of unique employees
      $empMap = [];

      // loop through
      foreach ($assessmentResults as $result) {
        $details = json_decode($result->details, true);
        $details = json_decode($details, true);

        // dd($details);
        $totalMark = $result->assesment->totalMark;

        foreach ($details as $record) {
          $employeeId = $record['employeeId'];
          $currTotal = $record['Total']; // Total mark of this record

          if (!isset($record[$employeeId])) {
            // map item  { employeeId, employeeName, totalMark, obtainedMark }
            // map[employeeId] = employeeId = item
            $temp = [
              'employeeId' => $employeeId,
              'totalMark' => 0,
              'obtainedMark' => 0
            ];

            $empMap[$employeeId] = $temp;
          }

          $empMap[$employeeId]['totalMark'] += $totalMark;
          $empMap[$employeeId]['obtainedMark'] += $currTotal;
        }
      }

      // dd($empMap);

      // employee - percentage map
      $empPercMap = [];

      foreach($empMap as $employeeId => $item) {
        $percentage = $item['totalMark'] > 0 ? ($item['obtainedMark'] / $item['totalMark']) * 100 : 0;

        $employee = Employee::find($employeeId);
        $employeeName = $employee->first_name . " " . $employee->last_name . " (" . $employee->emp_id . ")";

        $temp = [
          'employeeId' => $employeeId,
          'employeeName' => $employeeName,
          'imageURL' => $employee->image,
          'percentage' => $percentage
        ];

        $empPercMap[] = $temp;
      }

      usort($empPercMap, function($a, $b) {
        return $b['percentage'] - $a['percentage'];
      });

      $resArr = $short ? array_slice($empPercMap, 0, 5) : $empPercMap;

      return response()->json([
        'message' => 'Success!',
        'data' => $resArr
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }
}
