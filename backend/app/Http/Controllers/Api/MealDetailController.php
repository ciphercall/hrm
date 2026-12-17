<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\MealDetailRequest;
use App\Http\Resources\MealDetailResource;
use App\Models\MealDetail;
use Illuminate\Http\Request;

class MealDetailController extends Controller
{

    public function index()
    {
        $mealdetails = MealDetail::all();

        if($mealdetails->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return MealDetailResource::collection($mealdetails);
    }


    public function store(MealDetailRequest $request)
    {

            $mealdetail = MealDetail::create([
                'mealId' => $request->mealId,
                'employeeId' => $request->employeeId,
                'bMeal' => $request->bMeal,
                'lMeal' => $request->lMeal,
                'dMeal' => $request->dMeal,
                'mdDate' => $request->mdDate,
                'note' => $request->note,
            ]);

            return response()->json([
                'message' => 'MealDetail created successfully',
                'data' => new MealDetailResource($mealdetail),
            ],200);
        
    }


    public function show($id)
    {
        $mealdetail = MealDetail::find($id);
        if (!$mealdetail) {
            return response()->json(['message' => 'MealDetail not found'], 404);
        }
        return new MealDetailResource($mealdetail);
    }


    public function update(MealDetailRequest $request, $id)
    {
        $mealdetail = MealDetail::find($id);
        if (!$mealdetail) {
            return response()->json(['message' => 'MealDetail not found'], 404);
        }
        $mealdetail->update([
                'mealId' => $request->mealId,
                'employeeId' => $request->employeeId,
                'bMeal' => $request->bMeal,
                'lMeal' => $request->lMeal,
                'dMeal' => $request->dMeal,
                'mdDate' => $request->mdDate,
                'note' => $request->note,
        ]);
        return response()->json([
            'message' => 'MealDetail updated successfully',
            'data' => new MealDetailResource($mealdetail),
        ],200);
     }

    public function destroy($id)
    {
        $mealdetail = MealDetail::find($id);
        if (!$mealdetail) {
            return response()->json(['message' => 'MealDetail not found'], 404);
        }
        $mealdetail->delete();
        return response()->json([
            'message' => 'MealDetail deleted successfully',
        ],200);
    }
}
