<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ShiftRequest;
use App\Http\Resources\ShiftResource;
//use App\Models\Attendance;
use App\Models\Shift;
use App\Models\UserActivity;
use Illuminate\Http\Request;

class ShiftController extends Controller
{

    public function index()
    {
        $shifts = Shift::latest()->get();

        if($shifts->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return ShiftResource::collection($shifts);
    }


    public function create()
    {
        //
    }


    public function store(ShiftRequest $request)
    {
        $shift = Shift::create([
            'shiftName' => $request->shiftName,
            'departmentId' => $request->departmentId,
            'sectorId' => $request->sectorId,
            'startTime' => $request->startTime,
            'endTime' => $request->endTime,
        ]);

        // Store detailed information in JSON format in the UserActivity table
        $userActivity = UserActivity::create([
           'user_id' => auth()->user()->id,
           'module_name' => 'shift',
           'message' => 'New shift created successfully',
           'module_details' => json_encode([
               'shiftName' => $shift->shiftName,
               'departmentId' => $shift->departmentId,
               'sectorId' => $shift->sectorId,
               'startTime' => $shift->startTime,
               'endTime' => $shift->endTime,
           ]),
        ]);

        return response()->json([
            'message' => 'Shift created successfully',
            'data' => new ShiftResource($shift),
      ],200);
    }

    public function show($id)
    {
        $shift = Shift::find($id);
        if (!$shift) {
            return response()->json(['message' => 'Shift not found'], 404);
        }
        return new ShiftResource($shift);
    }


    public function edit($id)
    {
        //
    }

    public function update(ShiftRequest $request, $id)
    {
        $shift = Shift::find($id);

        $shift->update([
            'shiftName' => $request->shiftName,
            'departmentId' => $request->departmentId,
            'sectorId' => $request->sectorId,
            'startTime' => $request->startTime,
            'endTime' => $request->endTime,
        ]);
        $userActivity = UserActivity::create([
            'user_id' => auth()->user()->id,
            'module_name' => 'shift',
            'message' => $shift->shiftName.' '.'shift Updated Successfully!',
        ]);
        return response()->json([
            'message' => 'Shift updated successfully',
            'data' => new ShiftResource($shift),
        ],200);
    }


    public function destroy($id)
    {
        $shift = Shift::find($id);
        if (!$shift) {
            return response()->json(['message' => 'Shift not found'], 404);
        }
        /*Attendance::where('shift_id', $id)->get()->each->delete();*/
        $userActivity = UserActivity::create([
            'user_id' => auth()->user()->id,
            'module_name' => 'shift',
            'message' => $shift->shiftName.' '.'shift Deleted Successfully!',
        ]);
        $shift->delete();

        return response()->json([
            'message' => 'Shift deleted successfully',
        ],200);
    }
}
