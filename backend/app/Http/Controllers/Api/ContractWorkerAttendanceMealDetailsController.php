<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ContractWorkerAttendanceMealDetails;
use App\Http\Requests\ContractWorkerAttendanceMealDetailsRequest;
use App\Http\Resources\ContractWorkerAttendanceMealDetailsResource;


class ContractWorkerAttendanceMealDetailsController extends Controller
{

    public function index()
    {
        $cw_meal_attendance_details = ContractWorkerAttendanceMealDetails::latest()->get();

        if($cw_meal_attendance_details->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return ContractWorkerAttendanceMealDetailsResource::collection($cw_meal_attendance_details);
        }


    public function store(ContractWorkerAttendanceMealDetailsRequest $request)
    {
        $cw_meal_attendance_detail = ContractWorkerAttendanceMealDetails::orderBy('id', 'desc')->first();

        $cw_meal_attendance_detail = new ContractWorkerAttendanceMealDetails();
        $cw_meal_attendance_detail->fill($request->all());
        $cw_meal_attendance_detail->save();

        return response()->json([
            'message' => 'Contract Worker Attendance Meal Details created successfully',
            'data' => new ContractWorkerAttendanceMealDetailsResource($cw_meal_attendance_detail),
        ], 200);    }


    public function show($id)
    {
        $cw_meal_attendance_detail = ContractWorkerAttendanceMealDetails::find($id);
        if (!$cw_meal_attendance_detail) {
            return response()->json(['message' => 'Contract Worker Attendance Meal Details not found'], 404);
        }
        return new ContractWorkerAttendanceMealDetailsResource($cw_meal_attendance_detail);

    }

    public function update(ContractWorkerAttendanceMealDetailsRequest $request, $id)
    {
        try {
            $cw_meal_attendance_detail = ContractWorkerAttendanceMealDetails::find($id);
            if (!$cw_meal_attendance_detail) {
                return $this->sendError('Contract Worker Attendance Meal Details not found.');
            }
            $cw_meal_attendance_detail->fill($request->all());

            $cw_meal_attendance_detail->update();

            return response()->json([
                'message' => 'Contract Worker Attendance Meal Details Updated successfully',
                'data' => new ContractWorkerAttendanceMealDetailsResource($cw_meal_attendance_detail),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }    }


    public function destroy($id)
    {
        $cw_meal_attendance_detail = ContractWorkerAttendanceMealDetails::find($id);
        if (!$cw_meal_attendance_detail) {
            return response()->json(['message' => 'Contract Worker Attendance Meal Details not found'], 404);
        }
        $cw_meal_attendance_detail->delete();
        return response()->json([
            'message' => 'Contract Worker Attendance Meal Details deleted successfully',
        ],200);
    }
}
