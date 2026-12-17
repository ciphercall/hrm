<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ContractWorkerMealAttendance;
use App\Http\Requests\ContractWorkerMealAttendanceRequest;
use App\Http\Resources\ContractWorkerMealAttendanceResource;
use App\Models\ContractWorkerAttendanceMealDetails;

class ContractWorkerMealAttendanceController extends Controller
{
  public function index(Request $request)
  {
    $startDate = $request->startDate ?? now()->subMonth()->format('Y-m-d');
    $endDate = $request->endDate ?? now()->format('Y-m-d');
    $sectorId = $request->sectorId ?? null;
    $status = $request->status;
    $workerType = $request->workerType ?? null;

    $query = ContractWorkerMealAttendance::query()
    ->with('mealAttendanceDetails:id,mealAttendanceId,workerType');


    if ($sectorId) {
        $query->where('sectorId', $sectorId);
      }

    if ($startDate && $endDate) {
      $query->whereBetween('cwDate', [$startDate, $endDate]);
    }

    if ($status) {
      $query->where('status', $status);
    }

    if ($workerType) {
        $query->whereHas('mealAttendanceDetails', function ($q) use ($workerType) {
            $q->where('workerType', $workerType);
        });
    }

    $cw_meal_attendances = $query->latest()->get();

    if ($cw_meal_attendances->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }
    return ContractWorkerMealAttendanceResource::collection($cw_meal_attendances);
  }


  public function store(ContractWorkerMealAttendanceRequest $request)
  {
    $details = $request->details ?? [];

    $cw_meal_attendance = ContractWorkerMealAttendance::orderBy('id', 'desc')->first();

    $cw_meal_attendance = new ContractWorkerMealAttendance();
    $cw_meal_attendance->fill($request->all());
    $cw_meal_attendance->crBy = auth()->id();
    $cw_meal_attendance->status = 'pending';
    $cw_meal_attendance->save();

    $mealAttendanceId = $cw_meal_attendance->id;

    $totalMeals = 0;
    $totalPresent = 0;

    // Insert details with the id with a loop
    foreach ($details as $detail) {
      $detailRecord = new ContractWorkerAttendanceMealDetails();
      $detailRecord->conWorkerId = $detail['conWorkerId'];
      $detailRecord->mealAttendanceId = $mealAttendanceId;
      $detailRecord->breakfast = $detail['breakfast'];
      $detailRecord->lunch = $detail['lunch'];
      $detailRecord->dinner = $detail['dinner'];
      $detailRecord->workerType = $detail['workerType'];
      $detailRecord->workAttendance = $detail['workAttendance'];
      $detailRecord->cwDate = $request->cwDate;
      $detailRecord->save();

      $totalMeals += $detail['breakfast'];
      $totalMeals += $detail['lunch'];
      $totalMeals += $detail['dinner'];

    //   $totalPresent += strtolower($detail['workAttendance']) == 'p' ? 1 : 0;
    $totalPresent += (float)$detail['workAttendance'];
    }

    $cw_meal_attendance->totalMeals = $totalMeals;
    $cw_meal_attendance->totalPresent = $totalPresent;
    $cw_meal_attendance->save();

    return response()->json([
      'message' => 'Contract Worker Meal Attendance created successfully',
      'data' => new ContractWorkerMealAttendanceResource($cw_meal_attendance),
    ], 200);
  }


  public function show($id)
  {
    $cw_meal_attendance = ContractWorkerMealAttendance::with('mealAttendanceDetails')->find($id);

    // dd($cw_meal_attendance);

    if (!$cw_meal_attendance) {
      return response()->json(['message' => 'Contract Worker Meal Attendance not found'], 404);
    }

    $response = new ContractWorkerMealAttendanceResource($cw_meal_attendance, true);

    return response()->json([
      'message' => 'Success!',
      'data' => $response,
    ], 200);
  }


  public function update(ContractWorkerMealAttendanceRequest $request, $id)
  {
      try {
          $cw_meal_attendance = ContractWorkerMealAttendance::find($id);

          $details = $request->details;

          if (!$cw_meal_attendance) {
              return $this->sendError('Contract Worker Meal Attendance not found.');
          }

          // if already approved then don't allow edit
          if (strtolower($cw_meal_attendance->status) == 'approved') {
              return response()->json([
                  'message' => 'Cannot update attendance as it is approved!'
              ], 400);
          }

          $cw_meal_attendance->fill($request->all());
          $cw_meal_attendance->crBy = auth()->id();

          // first getAll with the id
          $mealAttendanceId = $cw_meal_attendance->id;

          $list = ContractWorkerAttendanceMealDetails::query()
              ->where('mealAttendanceId', $mealAttendanceId)->get();

          // Delete with foreach
          foreach ($list as $item) {
              $item->delete();
          }

          $totalMeals = 0;
          $totalPresent = 0.0; // Ensure totalPresent is a float to prevent rounding issues

          // Add with foreach
          foreach ($details as $detail) {
              $detailRecord = new ContractWorkerAttendanceMealDetails();
              $detailRecord->conWorkerId = $detail['conWorkerId'];
              $detailRecord->mealAttendanceId = $mealAttendanceId;
              $detailRecord->breakfast = $detail['breakfast'];
              $detailRecord->lunch = $detail['lunch'];
              $detailRecord->dinner = $detail['dinner'];
              $detailRecord->workerType = $detail['workerType'];
              $detailRecord->workAttendance = $detail['workAttendance'];
              $detailRecord->cwDate = $request->cwDate;

              $totalMeals += $detail['breakfast'];
              $totalMeals += $detail['lunch'];
              $totalMeals += $detail['dinner'];

              // Update totalPresent as a float to prevent rounding
              $totalPresent += (float)$detail['workAttendance'];

              $detailRecord->save();
          }

          $cw_meal_attendance->totalMeals = $totalMeals;
          $cw_meal_attendance->totalPresent = $totalPresent;
          $cw_meal_attendance->update();

          return response()->json([
              'message' => 'Contract Worker Meal Attendance Updated successfully',
              'data' => new ContractWorkerMealAttendanceResource($cw_meal_attendance),
          ], 200);
      } catch (\Exception $e) {
          return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
      }
  }

  public function statusUpdate(Request $request, $id)
  {
    $cw_meal_attendance = ContractWorkerMealAttendance::find($id);
    $cw_meal_attendance->status = $request->status;
    $cw_meal_attendance->appBy = auth()->id();


    $cw_meal_attendance->update();
    return response()->json([
      'message' => 'Contract Worker Meal Attendance Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $cw_meal_attendance = ContractWorkerMealAttendance::find($id);

    if (!$cw_meal_attendance) {
      return response()->json(['message' => 'Contract Worker Meal Attendance not found'], 404);
    }

    $mealAttendanceId = $cw_meal_attendance->id;

    $list = ContractWorkerAttendanceMealDetails::query()
      ->where('mealAttendanceId', $mealAttendanceId)->get();

    // Delete with foreach
    foreach ($list as $item) {
      $item->delete();
    }

    $cw_meal_attendance->delete();

    return response()->json([
      'message' => 'Contract Worker Meal Attendance deleted successfully',
    ], 200);
  }
}