<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\BazarDetailRequest;
use App\Http\Resources\BazarDetailResource;
use App\Models\BazarDetail;
use Illuminate\Http\Request;

class BazarDetailController extends Controller
{

    public function index()
    {
        $bazardetails = BazarDetail::all();

        if($bazardetails->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return BazarDetailResource::collection($bazardetails);
   }


    public function store(BazarDetailRequest $request)
    {
            $bazardetail = BazarDetail::create([
                'sectorId' => $request->sectorId,
                'note' => $request->note,
                'bDate' => $request->bDate,
                'bazarDetails' => json_encode($request->bazarDetails),
                'discount' => $request->discount,
                'othersAmount' => $request->othersAmount,
                'totalAmount' => $request->othersAmount,
            ]);

            return response()->json([
                'message' => 'Bazar Detail created successfully',
                'data' => new BazarDetailResource($bazardetail),
            ],200);

    }


    public function show($id)
    {
        $bazardetail = BazarDetail::find($id);
        if (!$bazardetail) {
            return response()->json(['message' => 'Bazar Detail not found'], 404);
        }
        return new BazarDetailResource($bazardetail);
    }


    public function update(BazarDetailRequest $request, $id)
    {
        $bazardetail = BazarDetail::find($id);
        if (!$bazardetail) {
            return response()->json(['message' => 'Bazar Details not found'], 404);
        }
        $bazardetail->update([
            'sectorId' => $request->sectorId,
            'note' => $request->note,
            'bDate' => $request->bDate,
            'bazarDetails' => json_encode($request->bazarDetails),
            'discount' => $request->discount,
            'othersAmount' => $request->othersAmount,
            'totalAmount' => $request->othersAmount,
        ]);
        return response()->json([
            'message' => 'Bazar Details updated successfully',
            'data' => new BazarDetailResource($bazardetail),
        ],200);
     }


    public function destroy($id)
    {
        $bazardetail = BazarDetail::find($id);
        if (!$bazardetail) {
            return response()->json(['message' => 'Bazar Details not found'], 404);
        }
        $bazardetail->delete();
        return response()->json([
            'message' => 'Bazar Details deleted successfully!',
        ],200);
    }
}
