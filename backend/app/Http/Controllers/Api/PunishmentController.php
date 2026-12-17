<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PunishmentRequest;
use App\Http\Resources\PunishmentResource;
use App\Models\Punishment;
use Illuminate\Http\Request;

class PunishmentController extends Controller
{

    // public function index()
    // {
    //     $punishments = Punishment::latest()->get();

    //     if($punishments->isEmpty()){
    //         return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    //     }
    //     return PunishmentResource::collection($punishments);
    // }

    public function index000(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $employeeId = $request->employeeId ?? null;
        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);

        $status = $request->status ?? null;

        $query = Punishment::query();

        // Filter by employeeId
        if ($employeeId) {
            $query->where('employeeId', $employeeId);
        }

        // Filter by Date range
        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        $punishments = $query->latest()->get();

        // Check if any punishments found
        if ($punishments->isEmpty()) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }

        // Use the PunishmentResource to transform the data
        $transformedPunishments = PunishmentResource::collection($punishments);

        // Return paginated punishments transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedPunishments
        ], 200);
    }

    public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $employeeId = $request->employeeId ?? null;
        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);

        $status = $request->status ?? null;
        $limit = $request->input('limit', 100);

        $query = Punishment::query();

        // Filter by employeeId
        if ($employeeId) {
            $query->where('employeeId', $employeeId);
        }

        // Filter by Date range
        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        //$punishments = $query->latest()->get();

        $punishments = $query->latest()
            ->paginate($limit);

        // Check if any punishments found
        // if ($punishments->isEmpty()) {
        //     return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        // }


        // Return paginated punishments transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => PunishmentResource::collection($punishments),
            'meta' => [
                'current_page' => $punishments->currentPage(),
                'last_page'    => $punishments->lastPage(),
                'per_page'     => $punishments->perPage(),
                'total'        => $punishments->total(),
            ]
        ], 200);
    }

    public function store(PunishmentRequest $request)
    {
        try {

            $punishment = new Punishment();

            $punishment->employeeId = $request->employeeId;
            $punishment->date = $request->date;
            $punishment->punishmentType = $request->punishmentType;
            $punishment->punishmentAmount = $request->punishmentAmount;
            $punishment->offense = $request->offense;
            $punishment->crBy = auth()->id();
            $punishment->status = 'pending';

            $punishment->save();
            // dd($punishment);

            return response()->json([
                'message' => ' Punishment created successfully',
                'data' => new PunishmentResource($punishment),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $punishment = Punishment::find($id);

        if (!$punishment) {
            return response()->json(['message' => 'Punishment not found'], 404);
        }
        return new PunishmentResource($punishment);
    }

    public function update(PunishmentRequest $request, $id)
    {
        try {

            $punishment = Punishment::find($id);

            if (!$punishment) {
                return $this->sendError('Punishment not found.');
            }

            $punishment->employeeId = $request->employeeId;
            $punishment->date = $request->date;
            $punishment->punishmentType = $request->punishmentType;
            $punishment->punishmentAmount = $request->punishmentAmount;
            $punishment->offense = $request->offense;
            $punishment->status = $request->status;

            $punishment->update();


            return response()->json([
                'message' => ' Punishment Updated successfully',
                'data' => new PunishmentResource($punishment),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function statusUpdate(Request $request, $id)
    {
        $punishment = Punishment::find($id);
        $punishment->status = $request->status;
        $punishment->appBy = auth()->id();

        $punishment->update();
        return response()->json([
            'message' => 'Punishment Status change successfully',
        ], 200);
    }

    public function destroy($id)
    {
        $punishment = Punishment::find($id);
        if (!$punishment) {
            return response()->json(['message' => 'Punishment not found'], 404);
        }
        $punishment->delete();
        return response()->json([
            'message' => 'Punishment deleted successfully',
        ], 200);
    }
}
