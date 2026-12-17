<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\LeaveTypeRequest;
use App\Http\Resources\LeaveTypeResource;
use App\Models\LeaveType;
use Illuminate\Http\Request;

class LeaveTypeController extends Controller
{

    public function index()
    {
     //Pagination
        // $leavetypes = LeaveType::latest()->paginate(20);
    //
        $leavetypes = LeaveType::latest()->get();

        if($leavetypes->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return LeaveTypeResource::collection($leavetypes);
    }

    //Pagination
    // public function search(Request $request)
    // {
    //     $query = LeaveType::query();
    //     if ($request->has('search')) {
    //         $searchTerm = $request->input('search');
    //         $query->where(function ($q) use ($searchTerm) {
    //             $q->where('lName', 'like', '%' . $searchTerm . '%');
    //         });
    //     }

    //     $leavetypes = $query->latest()->paginate(10);

    //     if ($leavetypes->isEmpty()) {
    //         return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    //     }

    //     return LeaveTypeResource::collection($leavetypes);
    // }
    //
    public function store(LeaveTypeRequest $request)
    {
        $leavetype = LeaveType::create([
            'lName' => $request->lName,
            'days' => $request->days,
            'isPaid' => $request->isPaid,
            'companyId'     => $request->companyId,
            'code'     => $request->code,
            'resetYearly'   => isset($request->resetYearly) ? (bool)$request->resetYearly : true,
            'allowNegative' => isset($request->allowNegative) ? (bool)$request->allowNegative : false,
            'description' => $request->description,
            'crBy'          => auth()->id() ?? $request->crBy,
            'status' => 'approved',
        ]);

        return response()->json([
            'message' => 'LeaveType created successfully',
            'data' => new LeaveTypeResource($leavetype),
        ],200);
    }


    public function show($id)
    {
        $leavetype = LeaveType::find($id);
        if (!$leavetype) {
            return response()->json(['message' => 'LeaveType not found'], 404);
        }
        return new LeaveTypeResource($leavetype);
    }

    public function update(LeaveTypeRequest $request, $id)
    {
        $leavetype = LeaveType::find($id);
        if (!$leavetype) {
            return response()->json(['message' => 'LeaveType not found'], 404);
        }
        $leavetype->update([
            'lName' => $request->lName,
            'days' => $request->days,
            'isPaid' => $request->isPaid,
            'companyId'     => $request->companyId,
            'code'     => $request->code,
            'resetYearly'   => isset($request->resetYearly) ? (bool)$request->resetYearly : $leavetype->resetYearly,
            'allowNegative' => isset($request->allowNegative) ? (bool)$request->allowNegative : $leavetype->allowNegative,
            'description' => $request->description,
            'status' => $request->status,
        ]);
        return response()->json([
            'message' => 'LeaveType updated successfully',
            'data' => new LeaveTypeResource($leavetype),
        ],200);
    }

    public function statusUpdate(Request $request,$id){
        $leavetype = LeaveType::find($id);
        $leavetype->status = $request->status;
        $leavetype->appBy = auth()->id();

        $leavetype->update();
        return response()->json([
            'message' => 'LeaveType Status change successfully',
        ],200);
    }
    public function destroy($id)
    {
        $leavetype = LeaveType::find($id);
        if (!$leavetype) {
            return response()->json(['message' => 'LeaveType not found'], 404);
        }
        $leavetype->delete();
        return response()->json([
            'message' => 'LeaveType deleted successfully',
        ],200);
    }
}