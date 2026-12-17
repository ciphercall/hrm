<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;

use App\Http\Requests\HolidayRequest;
use App\Http\Resources\HolidayResource;
use App\Models\Holiday;
use Illuminate\Http\Request;

class HolidayController extends Controller
{


        public function index()
        {
            $holidays = Holiday::latest()->get();

            if($holidays->isEmpty()){
                return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
            }
            return HolidayResource::collection($holidays);
        }



    public function store(HolidayRequest $request)
    {
        $overlapHoliday = Holiday::where('depHoliday', $request->depHoliday)
            ->where(function ($query) use ($request) {
                $query->where(function ($q) use ($request) {
                    $q->where('startDate', '<=', $request->startDate)
                        ->where('endDate', '>=', $request->startDate);
                })->orWhere(function ($q) use ($request) {
                    $q->where('startDate', '<=', $request->endDate)
                        ->where('endDate', '>=', $request->endDate);
                });
            })
            ->first();

        if ($overlapHoliday) {
            return response()->json([
                'message' => 'Holiday Already exists!',
            ], 200);
        } else {
            $holiday = Holiday::create([
                'holidayName' => $request->holidayName,
                'holidayType' => $request->holidayType,
                'depHoliday' => $request->depHoliday,
                'startDate' => $request->startDate,
                'endDate' => $request->endDate,
                'description' => $request->description,
                'status' => 'approved',
            ]);
            return response()->json([
                'message' => 'Holiday created successfully',
                'data' => new HolidayResource($holiday),
            ], 200);
        }
    }


    public function show($id)
    {
        $holiday = Holiday::find($id);
        if (!$holiday) {
            return response()->json(['message' => 'Holiday not found'], 404);
        }
        return new HolidayResource($holiday);
    }


    public function update(HolidayRequest $request, $id)
    {
        $holiday = Holiday::find($id);
        if (!$holiday) {
            return response()->json(['message' => 'Holiday not found'], 404);
        }
        $holiday->update([
            'holidayName' => $request->holidayName,
            'holidayType' => $request->holidayType,
            'depHoliday' => $request->depHoliday,
            'startDate' => $request->startDate,
            'endDate' => $request->endDate,
            'description' => $request->description,
            'status' => $request->status,
        ]);
        return response()->json([
            'message' => 'Holiday updated successfully',
            'data' => new HolidayResource($holiday),
        ],200);
    }

    public function statusUpdate(Request $request,$id){
        $holiday = Holiday::find($id);
        $holiday->status = $request->status;
        $holiday->update();
        return response()->json([
            'message' => 'Holiday Status change successfully',
        ],200);
    }
    public function destroy($id)
    {
        $holiday = Holiday::find($id);
        if (!$holiday) {
            return response()->json(['message' => 'Holiday not found'], 404);
        }
        $holiday->delete();
        return response()->json([
            'message' => 'Holiday deleted successfully',
        ],200);
    }
}
