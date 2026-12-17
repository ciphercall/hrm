<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BazarDepositRequest;
use App\Http\Resources\BazarDepositResource;
use App\Models\Bazar;
use App\Models\BazarDeposit;
use App\Models\Sector;
use App\Models\UserActivity;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;


class BazarDepositController extends Controller
{
  use SectorFilter;
  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $bazarDepositId = $request->bazarDepositId ?? null;
    $departmentId = $request->departmentId ?? null;
    $sectorId = $request->sectorId ?? null;
    $depType = $request->depType ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;

    $query = BazarDeposit::query();
    $query = $this->applySectorFilter($query);
    // Filter by bazarDepositId
    if ($bazarDepositId) {
      $query->where('bazarDepositId', 'LIKE', '%' . $bazarDepositId . '%');
    }

    //Filter by departmentId
    if ($departmentId) {
      $query->orWhere('departmentId', $departmentId);
    }

    //Filter by sectorId
    if ($sectorId) {
      $query->where('sectorId', $sectorId);
    }

    //Filter by depType
    if ($depType) {
      $query->orWhere('depType', $depType);
    }

    // Filter by depDate range
    if ($startDate && $endDate) {
      $query->whereBetween('depDate', [$startDate, $endDate]);
    }
    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

     $bazardeposits = $query->latest()->get();

    // Check if any bazardeposits found
    if ($bazardeposits->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the BazarDepositResource to transform the data
    $transformedBazarDeposits = BazarDepositResource::collection($bazardeposits);

    // Return paginated bazardeposits transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedBazarDeposits
    ], 200);
  }

  //    public function sectorWiseBazarDeposit(){
  //
  //    }


  public function store(BazarDepositRequest $request)
  {
    // Validate, this is for backdate posting validation
    // $svc = new \App\Services\BazarDepositService();
    // $isValidByDate = $svc->validateByDate($request->depDate, $request->sectorId);

    // if(!$isValidByDate) {
    //   return response()->json([
    //     'message' => 'Cannot post deposit on this date!'
    //   ], 400);
    // }

    $lastBazardeposit = DB::table('bazar_deposits')->latest('id')->first();

    if ($lastBazardeposit) {
      $nextId = $lastBazardeposit->id + 1;
    } else {
      $nextId = 1;
    }
    $bazardeposit = BazarDeposit::create([
      'bazarDepositId' => 'bdp-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
      'departmentId' => $request->departmentId,
      'sectorId' => $request->sectorId,
      'depType' => $request->depType,
      'dAmount' => $request->dAmount,
      'depDate' => $request->depDate,
      'crBy' => auth()->id(),
      'note' => $request->note,
      'status' => 'pending',
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'BazarDeposit',
      'message' => 'New BazarDeposit created successfully',
      'module_details' => json_encode([
        'departmentId' => $bazardeposit->departmentId,
        'sectorId' => $bazardeposit->sectorId,
        'depType' => $bazardeposit->depType,
        'dAmount' => $bazardeposit->dAmount,
        'depDate' => $bazardeposit->depDate,
      ]),
    ]);

    return response()->json([
      'message' => 'BazarDeposit created successfully',
      'data' => new BazarDepositResource($bazardeposit),
    ], 200);
  }


  public function show($id)
  {
    $bazardeposit = BazarDeposit::find($id);
    if (!$bazardeposit) {
      return response()->json(['message' => 'BazarDeposit not found'], 404);
    }
    return new BazarDepositResource($bazardeposit);
  }


  public function update(BazarDepositRequest $request, $id)
  {
    $bazardeposit = BazarDeposit::find($id);
    if (!$bazardeposit) {
      return response()->json(['message' => 'BazarDeposit not found'], 404);
    }
    $bazardeposit->update([
      'departmentId' => $request->departmentId,
      'sectorId' => $request->sectorId,
      'depType' => $request->depType,
      'dAmount' => $request->dAmount,
      'totalDAmount' => $request->totalDAmount,
      'depDate' => $request->depDate,
      'note' => $request->note,
      'status' => 'pending',
    ]);

    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'BazarDeposit',
      'message' => 'BazarDeposit Updated Successfully!',
      // 'message' => $bazardeposit->dAmount.' '.'BazarDeposit Updated Successfully!',

    ]);
    return response()->json([
      'message' => 'BazarDeposit updated successfully',
      'data' => new BazarDepositResource($bazardeposit),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    try {
      $bazardeposit = BazarDeposit::find($id);

      if (strtolower($bazardeposit->status) == 'approved') {
        return response()->json([
          'message' => 'Already Approved!',
          'data' => $bazardeposit
        ], 400);
      }

      $bazardeposit->appBy = auth()->id();
      $bazardeposit->status = $request->status;

      if (strtolower($request->status) == 'approved') {
        $latestApproved = BazarDeposit::query()
          ->where('sectorId', $bazardeposit->sectorId)
          ->whereIn('status', ['approved', 'Approved'])
          ->latest()
          ->first();

        $totalDAmount = $latestApproved ? $latestApproved->totalDAmount + $bazardeposit->dAmount : $bazardeposit->dAmount;
        $bazardeposit->totalDAmount = $totalDAmount;
      }

      $bazardeposit->update();
      return response()->json([
        'message' => 'BazarDeposit Status change successfully',
        'data' => $bazardeposit
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error', 500);
    }
  }


  public function destroy($id)
  {
    $bazardeposit = BazarDeposit::find($id);
    if (!$bazardeposit) {
      return response()->json(['message' => 'BazarDeposit not found'], 404);
    }
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'BazarDeposit',
      'message' => 'BazarDeposit Deleted Successfully!',
    ]);
    $bazardeposit->delete();
    return response()->json([
      'message' => 'BazarDeposit deleted successfully',
    ], 200);
  }

  public function getBalance(Request $request)
  {
    try {
      // first query all sectors
      $svc = new \App\Services\MealProviderConsumerService();
      $sectors = $svc->getProvidersOptionsList();

      // Resultant array
      $res = [];

      // Query the latest approved deposit for each sector
      foreach ($sectors as $sector) {
        $deposit = BazarDeposit::query()
          ->where('sectorId', $sector->id)
          ->latest()
          ->first();

        $bazar = Bazar::query()
          ->where('sectorId', $sector->id)
          ->latest()
          ->first();

        $depTotal = $deposit ? $deposit->totalDAmount : 0;
        $bazarTotal = $bazar ? $bazar->sumTotalAmount : 0;

        $balance = $depTotal - $bazarTotal;

        $balanceRes = [
          'sectorId' => $sector->id,
          'sectorName' => $sector->name,
          'balance' => $balance
        ];

        $res[] = $balanceRes;
      }

      return response()->json([
        'message' => 'Success',
        'data' => $res
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error',
        'error' => $e
      ], 500);
    }
  }

  public function getBazarCosts(Request $request)
  {
      try {
          // Initialize services
          $mealSvc = new \App\Services\MealService();
          $cookmealSvc = new \App\Services\Payroll\MealService();

          // Get month from the request and calculate the start and end dates
          $month = $request->month;
          $startDate = Carbon::parse($month)->startOfMonth()->format('Y-m-d');
          $endDate = Carbon::parse($month)->endOfMonth()->format('Y-m-d');

          // Get all sectors that provide meals
          $sectors = Sector::query()->where('isMealProvider', 1)->get();
          $results = [];

          // Loop through each sector
          foreach ($sectors as $sector) {
              // Retrieve bazar costs, meal counts, cook meal counts, and outsider counts
              $bazarCostTotal = $mealSvc->getBazarCost($sector->id, $startDate, $endDate, $month);
              $mealCounts = $mealSvc->countMeals($sector->id, $startDate, $endDate, $month);
              $cookMealCounts = $cookmealSvc->calculateCookTotal($month, $sector->id);
              $outsiderCount = $mealSvc->countOutsiderMeals($sector->id, $startDate, $endDate);

              // Calculate total employee meal count (insiders + outsiders)
              $totalEmployeeMealCount = $mealCounts['mealCount'] + $outsiderCount;

              // Calculate net bazar cost and average cost per meal
              $netBazarCost = $bazarCostTotal - $mealCounts['guestCost'] - $mealCounts['otherMealsCost'];
              $avgCost =$totalEmployeeMealCount > 0 ? $netBazarCost / $totalEmployeeMealCount : 0;

              // Prevent division by zero and calculate total cook amount
              $totalCook = $cookMealCounts['totalCookMealCount'] / 2;
              $totalCookAmount = $totalEmployeeMealCount > 0
                  ? ($totalCook * round($avgCost, 2)) / $totalEmployeeMealCount
                  : 0;

              // Calculate overall average cost
              $overallAverageCost = $avgCost + $totalCookAmount;

              // Prepare data for this sector
              $sectorData = [
                  'sectorId' => $sector->id,
                  'sectorName' => $sector->name,
                  'avgCost' => round($overallAverageCost, 2),
                  'bazarCostTotal' => $bazarCostTotal,
                  'netMealCost' => $netBazarCost,
                  'employeeMealCount' => $totalEmployeeMealCount,
                  'insiderCount' => $mealCounts['mealCount'],
                  'outsiderCount' => $outsiderCount,
                  'cookCount' => $cookMealCounts['totalCookMealCount'],
                  'guestCount' => $mealCounts['guestCount'],
                  'guestCost' => $mealCounts['guestCost'],
                  'othersCount' => $mealCounts['otherMealsCount'],
                  'othersCost' => $mealCounts['otherMealsCost']
              ];

              // Add sector data to results
              $results[] = $sectorData;
          }

          // Return success response with data
          return response()->json([
              'message' => 'Success',
              'data' => $results
          ], 200);
      } catch (\Exception $e) {
          // Handle and return error response
          return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error', 500);
      }
  }


}
