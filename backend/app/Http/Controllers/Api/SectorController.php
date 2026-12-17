<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SectorRequest;
use App\Http\Resources\SectorResource;
use App\Models\MealProviderConsumerMap;
use App\Models\Sector;
use App\Models\UserManagesSectors;
use App\Traits\SectorFilter;
use Illuminate\Http\Request;

class SectorController extends Controller
{
  use SectorFilter;

  public function index()
  {
    $query = Sector::query();
    $query = $this->applySectorFilter($query, 'id');
    $sectors = $query->get();
    if ($sectors->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }
    return SectorResource::collection($sectors);
  }

  public function store(SectorRequest $request)
  {
    $svc = new \App\Services\MealProviderConsumerService();

    $sector = Sector::create([
      'sectorCode' => $request->sectorCode,
      'name' => $request->name,
      'isFarm' => $request->isFarm,
      'isMealProvider' => $request->isMealProvider,
      'messName' => $request->messName,
      'isSalesPoint' => $request->isSalesPoint,
      'description' => $request->description,
      'status' => 'approved',
    ]);

    if (!$sector->sectorCode) {
      $code = (int) $sector->id;
      if (Sector::withTrashed()->where('sectorCode', $code)->exists()) {
        $code = (int) Sector::withTrashed()->max('sectorCode') + 1;
      }
      $sector->sectorCode = $code;
      $sector->save();
    }

    $record = $svc->createOnStore($request->isMealProvider, $request->providerId, $sector->id);

    return response()->json([
      'message' => 'Sector created successfully',
      'data' => new SectorResource($sector),
    ], 200);
  }


  public function show($id)
  {
    $sector = Sector::find($id);
    if (!$sector) {
      return response()->json(['message' => 'Sector not found'], 404);
    }

    // Find map record
    $record = MealProviderConsumerMap::with(['provider'])
    ->where('consumerId', $sector->id)
    ->first();

    $transformed = new SectorResource($sector, $record);
    // append into transformed
    // $transformed['mealProvider'] = $record;

    // dd($transformed);
    return response()->json([
      'message' => 'Success!',
      'data' => $transformed
    ], 200);
  }


  public function update(SectorRequest $request, $id)
  {
    $sector = Sector::find($id);

    if (!$sector) {
      return response()->json(['message' => 'Sector not found'], 404);
    }

    $sector->update([
      'sectorCode' => $request->filled('sectorCode') ? $request->sectorCode : $sector->sectorCode,
      'name' => $request->name,
      'isFarm' => $request->isFarm,
      'isMealProvider' => $request->isMealProvider,
      'messName' => $request->messName,
      'isSalesPoint' => $request->isSalesPoint,
      'description' => $request->description,
      'status' => $request->status,
    ]);

    $svc = new \App\Services\MealProviderConsumerService();
    $record = $svc->createOrUpdateOnUpdate($request->isMealProvider, $request->providerId, $sector->id);

    return response()->json([
      'message' => 'Sector updated successfully',
      'data' => new SectorResource($sector),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    $sector = Sector::find($id);
    $sector->status = $request->status;
    $sector->update();
    return response()->json([
      'message' => 'Sector Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $sector = Sector::find($id);
    if (!$sector) {
      return response()->json(['message' => 'Sector not found'], 404);
    }
    UserManagesSectors::where('sectorId', $id)->delete();
    $sector->delete();
    return response()->json([
      'message' => 'Sector Deleted Successfully',
    ], 200);
  }

  public function getSectorList(Request $request)
  {
    $mealProvider = $request->mealProvider;
    $salesPoint = $request->salesPoint;

    $svc = new \App\Services\MealProviderConsumerService();

    if ($mealProvider) {
      // Query mealproviders with their consumers list => make a service class method
      $sectors = $svc->getProvidersOptionsList();
      return response()->json([
        'data' => $sectors
      ], 200);
    }

    if ($salesPoint) {

    }

    $approvedSectors = Sector::where('status', 'approved')
      ->select('id', 'sectorCode', 'name', 'isFarm', 'isMealProvider', 'isSalesPoint')
      ->get();

    return response()->json([
      'data' => $approvedSectors
    ], 200);
  }
  public function getApprovedSectors()
  {
      $sectors = Sector::select('id', 'sectorCode', 'name', 'isFarm')
                       ->where('status', 'approved')
                       ->get();
                       return response()->json([
                        'data' => $sectors
                      ], 200);
  }
}
