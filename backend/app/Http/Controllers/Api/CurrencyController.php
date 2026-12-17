<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\CurrencyRequest;
use App\Http\Resources\CurrencyResource;
use App\Models\Currency;
use Illuminate\Http\Request;

class CurrencyController extends Controller
{

    public function index()
    {
        $currencies = Currency::all();

        if($currencies->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return CurrencyResource::collection($currencies);
    }


    public function store(CurrencyRequest $request)
    {
        $currency = Currency::create([
            'currName' => $request->currName,
            'currSymbol' => $request->currSymbol,
            'currPosition' => $request->currPosition,
            'currDate' => $request->currDate,
            'currTime' => $request->currTime,
        ]);
        return response()->json([
            'message' => 'Currency created successfully',
            'data' => new CurrencyResource($currency),
        ],200);
    }


    public function show($id)
    {
        $currency = Currency::find($id);
        if (!$currency) {
            return response()->json(['message' => 'Currency not found'], 404);
        }
        return new CurrencyResource($currency);

    }


    public function update(CurrencyRequest $request, $id)
    {
        $currency = Currency::find($id);
        if (!$currency) {
            return response()->json(['message' => 'Currency not found'], 404);
        }
        $currency->update([
            'currName' => $request->currName,
            'currSymbol' => $request->currSymbol,
            'currPosition' => $request->currPosition,
            'currDate' => $request->currDate,
            'currTime' => $request->currTime,
        ]);
        return response()->json([
            'message' => 'Currency updated successfully',
            'data' => new CurrencyResource($currency),
        ],200);
    }


    public function destroy($id)
    {
        $currency = Currency::find($id);
        if (!$currency) {
            return response()->json(['message' => 'Currency not found'], 404);
        }
        $currency->delete();
        return response()->json([
            'message' => 'Currency deleted successfully',
        ],200);
    }
}
