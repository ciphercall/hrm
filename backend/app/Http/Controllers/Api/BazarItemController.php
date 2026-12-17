<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\BazarItemRequest;
use App\Http\Resources\BazarItemResource;
use App\Models\BazarItem;
use Illuminate\Http\Request;

class BazarItemController extends Controller
{

    public function index()
    {

        $bazaritems = BazarItem::latest()->get();

        if($bazaritems->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return BazarItemResource::collection($bazaritems);
    }

    public function store(BazarItemRequest $request)
    {

            $bazaritem = BazarItem::create([
                'itemName' => $request->itemName,
                'unit' => $request->unit,
                'note' => $request->note,
            ]);

            return response()->json([
                'message' => 'BazarItem created successfully',
                'data' => new BazarItemResource($bazaritem),
            ],200);

    }



    public function show($id)
    {
        $bazaritem = BazarItem::find($id);
        if (!$bazaritem) {
            return response()->json(['message' => 'BazarItem not found'], 404);
        }
        return new BazarItemResource($bazaritem);
     }

    public function update(BazarItemRequest $request, $id)
    {
        $bazaritem = BazarItem::find($id);
        if (!$bazaritem) {
            return response()->json(['message' => 'BazarItem not found'], 404);
        }
        $bazaritem->update([
            'itemName' => $request->itemName,
            'unit' => $request->unit,
            'note' => $request->note,
        ]);
        return response()->json([
            'message' => 'BazarItem updated successfully',
            'data' => new BazarItemResource($bazaritem),
        ],200);
     }



    public function destroy($id)
    {
        $bazaritem = BazarItem::find($id);
        if (!$bazaritem) {
            return response()->json(['message' => 'BazarItem not found'], 404);
        }
        $bazaritem->delete();
        return response()->json([
            'message' => 'BazarItem deleted successfully',
        ],200);
    }
}
