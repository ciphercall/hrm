<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BazarRequest;
use App\Http\Resources\BazarResource;
use App\Models\Bazar;
use App\Models\UserActivity;
use App\Models\UserManagesSectors;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;


class BazarController extends Controller
{
  use SectorFilter;
  public function index(Request $request)
  {
    $oneMonthAgo = now()->subMonth()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $bId = $request->bId ?? null;
    $sectorId = $request->sectorId ?? null;
    $totalAmount = $request->totalAmount ?? null;
    $startDate = $request->input('startDate', $oneMonthAgo);
    $endDate = $request->input('endDate', $today);
    $status = $request->status ?? null;

    $query = Bazar::query();
    $query = $this->applySectorFilter($query);

    $countQuery = Bazar::query();
    $countQuery = $this->applySectorFilter($countQuery);

    if ($bId) {
      $query->where('bId', 'LIKE', '%' . $bId . '%');
      $countQuery->where('bId', 'LIKE', '%' . $bId . '%');
    }
    if ($sectorId) {
      $query->where('sectorId', $sectorId);
      $countQuery->where('sectorId', $sectorId);
    }
    if ($totalAmount) {
      $query->where('totalAmount', $totalAmount);
      $countQuery->where('totalAmount', $totalAmount);
    }
    if ($startDate && $endDate) {
      $query->whereBetween('bDate', [$startDate, $endDate]);
      $countQuery->whereBetween('bDate', [$startDate, $endDate]);
    }
    if ($status) {
      $query->where('status', $status);
      $countQuery->where('status', $status);
    }

    $totalCount = $countQuery->count();
    $limit = $totalCount > 30 ? 30 : $totalCount;

    $bazars = $query->latest()->paginate($limit);

    if ($bazars->isEmpty()) {
      return response()->json([
        'message' => 'No Bazar found',
        'data' => [],
        'totalCount' => 0
      ], 200);
    }

    $transformedBazars = BazarResource::collection($bazars);

    return response()->json([
      'message' => 'Success!',
      'data' => $transformedBazars,
      'totalCount' => $totalCount
    ], 200);
  }

  public function sectorWiseBazarAmount()
  {
    $query = Bazar::query();
    $query = $this->applySectorFilter($query);
    $sectorWiseTotalAmount = $query->with('sector')
      ->selectRaw('sectorId, sum(totalAmount) as totalAmount')
      ->groupBy('sectorId')
      ->get();
    $transformedData = $sectorWiseTotalAmount->map(function ($item) {
      return [
        'sectorId' => $item->sectorId,
        'sectorName' => $item->sector->name ?? 'null',
        'totalAmount' => $item->totalAmount,
      ];
    });
    return response()->json([
      'data' => $transformedData
    ], 200);
  }


  public function store(BazarRequest $request)
  {
    // Validation
    // if already exists a pending of this sector, then deny creation
    $pending = Bazar::query()
      ->where('sectorId', $request->sectorId)
      ->whereIn('status', ['pending', 'Pending'])
      ->latest()
      ->first();

    if ($pending) {
      return response()->json([
        'message' => 'Pending bazar exists for this sector!',
      ], 400);
    }

    $bazar = Bazar::create([
      'bId' => 'baz-' . str_pad(Bazar::max('id') + 1, 3, '0', STR_PAD_LEFT),
      'sectorId' => $request->sectorId,
      'bDate' => $request->bDate,
      'totalAmount' => $request->totalAmount,
      'discount' => $request->discount,
      'othersAmount' => $request->othersAmount,
      'crBy' => auth()->id(),
      'bazarDetails' => json_encode($request->bazarDetails),
      'note' => $request->note,
      'status' => "pending",
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Bazar',
      'message' => 'New Bazar created successfully',
      'module_details' => json_encode([
        'sectorId' => $bazar->sectorId,
        'bDate' => $bazar->bDate,
        'totalAmount' => $bazar->totalAmount,
        'discount' => $bazar->discount,
        'othersAmount' => $bazar->othersAmount,
        'bazarDetails' => json_encode($bazar->bazarDetails),
        'note' => $bazar->note,
      ]),
    ]);

    return response()->json([
      'message' => 'Bazar created successfully',
      'data' => new BazarResource($bazar),
    ], 200);
  }

  public function show($id)
  {
    $bazar = Bazar::find($id);
    if (!$bazar) {
      return response()->json(['message' => 'Bazar not found'], 404);
    }
    return new BazarResource($bazar);
  }


  public function update(BazarRequest $request, $id)
  {
    $bazar = Bazar::find($id);
    if (!$bazar) {
      return response()->json(['message' => 'Bazar not found'], 404);
    }
    $bazar->update([
      'sectorId' => $request->sectorId,
      'bDate' => $request->bDate,
      'totalAmount' => $request->totalAmount,
      'sumTotalAmount' => $request->sumTotalAmount,
      'discount' => $request->discount,
      'othersAmount' => $request->othersAmount,
      'bazarDetails' => json_encode($request->bazarDetails),
      'note' => $request->note,
      'status' => 'pending'
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Bazar',
      'message' => 'Bazar Updated Successfully!',

    ]);
    return response()->json([
      'message' => 'Bazar updated successfully',
      'data' => new BazarResource($bazar),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    $bazar = Bazar::find($id);

    if (strtolower($bazar->status) === 'approved') {
      return response()->json([
        'message' => 'Bazar is already approved!',
      ], 400);
    }

    $bazar->status = $request->status;
    $bazar->appBy = auth()->id();

    if (strtolower($request->status) === 'approved') {
      $latestApproved = Bazar::query()
        ->where('sectorId', $bazar->sectorId)
        ->whereIn('status', ['approved', 'Approved'])
        ->latest()
        ->first();

      $sumTotalAmount = $latestApproved ? $latestApproved->sumTotalAmount + $bazar->totalAmount : $bazar->totalAmount;

      $bazar->sumTotalAmount = $sumTotalAmount;
    }

    $bazar->update();
    return response()->json([
      'message' => 'Bazar Status change successfully',
    ], 200);
  }


  public function destroy($id)
  {
    $bazar = Bazar::find($id);
    if (!$bazar) {
      return response()->json(['message' => 'Bazar not found'], 404);
    }
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Bazar',
      'message' => 'Bazar Deleted Successfully!',
    ]);
    $bazar->delete();
    return response()->json([
      'message' => 'Bazar deleted successfully',
    ], 200);
  }

  public function searchBySectorIdDate(Request $request)
  {

    $month = $request->month;
    $sectorId = $request->sectorId;

    if (!$month || !$sectorId) {
      return response()->json(['message' => 'Missing parameters'], 400);
    }

    $bazarList = Bazar::where('sectorId', $sectorId)
      ->whereYear('created_at', '=', Carbon::parse($month)->year)
      ->whereMonth('created_at', '=', Carbon::parse($month)->month)
      ->get();
    if ($bazarList->isEmpty()) {
      return response()->json(['message' => 'Data not found'], 404);
    }

    $responseData = [];
    foreach ($bazarList as $bazar) {
      $bazarDetails = json_decode($bazar->bazarDetails);
      $bazar->bazarDetails = $bazarDetails;
      $responseData[] = $bazar;
    }

    return response()->json([
      'message' => 'Bazar Details get successfully!',
      'totalBazarOfMonth' => $bazarList->sum('totalAmount'),
      'data' => $responseData
    ], 200);
  }
}