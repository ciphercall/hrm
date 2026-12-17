<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GuestRequest;
use App\Http\Resources\GuestResource;
use App\Models\Guest;
use App\Models\guestHasSectors;
use App\Traits\SectorFilter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GuestController extends Controller
{
  use SectorFilter;

  public function index(Request $request)
  {

    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $guestId = $request->guestId ?? null;
    $sectorId = $request->sectorId ?? null;
    $mealDate = $request->mealDate ?? null; 
    $guestName = $request->guestName ?? null;
    $guestPhoneNumber = $request->guestPhoneNumber ?? null;
    $comeFrom = $request->comeFrom ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $startDate = $startDate ?? $oneYearAgo;
    $endDate = $endDate ?? $today;

    $status = $request->status ?? null;

    $query = Guest::query(); 
    $query = $this->sectorGuestsFilter($query); 

    if($sectorId) {
      $guestIds = guestHasSectors::where('sectorId', $sectorId)->pluck('guestId')->toArray();
      $query = $query->whereIn('id', $guestIds); 
    }

    if($mealDate) {
      $query = $query
        ->where('comeDate', '<=', $mealDate)
        ->where('goDate', '>=', $mealDate)
        ->where('status', 'approved');
    }

    // Filter by guestId
    if ($guestId) {
      $query->where('guestId', 'LIKE', '%' . $guestId . '%');
    }

    //Filter by guestName
    if ($guestName) {
      $query->orWhere('guestName', 'LIKE', '%' . $guestName . '%');
    }

    //Filter by  guestPhoneNumber
    if ($guestPhoneNumber) {
      $query->orWhere('guestPhoneNumber', 'LIKE', '%' . $guestPhoneNumber . '%');
    }

    //Filter by comeFrom
    if ($comeFrom) {
      $query->orWhere('comeFrom', $comeFrom);
    }

    // Filter by comeDate range
    if ($startDate && $endDate && !$mealDate) {
      $query->whereBetween('comeDate', [$startDate, $endDate]);
    }
    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // $raw = $query->toSql(); 
    // $bindings = $query->getBindings(); 

    // return response()->json([
    //   'message' => 'Success!',
    //   'sql' => $raw, 
    //   'bindigs' => $bindings
    // ], 200);

    // Fetch guests with eager loading of related data
    if ($query) {
      $guests = $query->with(['sectors'])->latest()->paginate(10);
    } else {
      $guests =  Guest::with(['sectors'])->latest()->paginate(10);
    }

    // Check if any guests found
    if ($guests->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the GuestResource to transform the data
    $transformedGuests = GuestResource::collection($guests);

    // Return paginated guests transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedGuests
    ], 200);
  }

  public function store(GuestRequest $request)
  {

    $lastGuest = DB::table('guests')->latest('id')->first();

    if ($lastGuest) {
      $nextId = $lastGuest->id + 1;
    } else {
      $nextId = 1;
    }

    $sectorIds = $request->sectorIds; 

    $guest = Guest::create([
      'guestId' => 'gst-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
      'guestName' => $request->guestName,
      'guestPhoneNumber' => $request->guestPhoneNumber,
      'guestType' => $request->guestType,
      'guestMeal' => $request->guestMeal,
      'sectorId' => $request->sectorId,
      'comeFrom' => $request->comeFrom,
      'comeDate' => $request->comeDate,
      'goDate' => $request->goDate,
      'crBy' => auth()->id(),
      'guestDetails' => $request->guestDetails,
      'note' => $request->note,
      'status' => 'pending',
    ]);

    foreach($sectorIds as $sectorId) {
      $guestId = $guest->id; 

      $record = new guestHasSectors(); 
      $record->guestId = $guestId; 
      $record->sectorId = $sectorId; 
      $record->save(); 
    }

    return response()->json([
      'message' => 'Guest created successfully',
      'data' => new GuestResource($guest),
    ], 200);
  }
  public function show($id)
  {
    $guest = Guest::with(['sectors'])->find($id);
    if (!$guest) {
      return response()->json(['message' => 'Guest not found'], 404);
    }
    return new GuestResource($guest, true);
  }

  public function update(GuestRequest $request, $id)
  {
    $guest = Guest::find($id);

    if (!$guest) {
      return response()->json(['message' => 'Guest not found'], 404);
    }

    $sectorIds = $request->sectorIds; 

    $guest->update([
      'guestName' => $request->guestName,
      'guestPhoneNumber' => $request->guestPhoneNumber,
      'guestType' => $request->guestType,
      'guestMeal' => $request->guestMeal,
      'sectorId' => $request->sectorId,
      'comeFrom' => $request->comeFrom,
      'comeDate' => $request->comeDate,
      'goDate' => $request->goDate,
      'note' => $request->note,
      'guestDetails' => $request->guestDetails,
      'status' => $request->status 
    ]);

    // Get existing records and remove them 
    $existingRecords = guestHasSectors::query()
      ->where('guestId', $guest->id)
      ->get(); 

    foreach($existingRecords as $record) {
      $record->delete(); 
    }

    // Add the new ones 
    foreach($sectorIds as $sectorId) {
      $guestId = $guest->id; 

      $record = new guestHasSectors(); 
      $record->guestId = $guestId; 
      $record->sectorId = $sectorId; 
      $record->save(); 
    }

    return response()->json([
      'message' => 'Guest updated successfully',
      'data' => new GuestResource($guest),
    ], 200);
  }
  public function statusUpdate(Request $request, $id)
  {
    $guest = Guest::find($id);
    $guest->status = $request->status;
    $guest->appBy = auth()->id();

    $guest->update();
    return response()->json([
      'message' => 'Guest Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $guest = Guest::find($id);
    if (!$guest) {
      return response()->json(['message' => 'Guest not found'], 404);
    }
    $guest->delete();
    return response()->json([
      'message' => 'Guest deleted successfully',
    ], 200);
  }
}
