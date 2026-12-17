<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MealRequest;
use App\Http\Resources\MealDetailResource;
use App\Http\Resources\MealResource;
use App\Http\Resources\SectorDataResource;
use App\Http\Resources\UserWithPermissionResource;
use App\Models\Bazar;
use App\Models\HrSetting;
use App\Models\Meal;
use App\Models\User;
use App\Models\Payroll;
use App\Models\UserHasRoles;
use App\Models\UserManagesSectors;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class MealController extends Controller
{
  use SectorFilter;

  public function index(Request $request)
  {
    $oneMonthAgo = now()->subMonth()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $mealId = $request->mealId ?? null;
    $sectorId = $request->sectorId ?? null;

    $startDate = $request->input('startDate', $oneMonthAgo);
    $endDate = $request->input('endDate', $today);

    $startDate  = $startDate ?? $oneMonthAgo;
    $endDate  = $endDate ?? $today;

    $status = $request->status ?? null;

    $query = Meal::query();
    $query = $this->applySectorFilter($query);

    $countQuery = Meal::query();
    $countQuery = $this->applySectorFilter($countQuery);

    // Filter by mealId
    if ($mealId) {
      $query->where('mealId', 'LIKE', '%' . $mealId . '%');
      $countQuery->where('mealId', 'LIKE', '%' . $mealId . '%');
    }

    //Filter by sectorId
    if ($sectorId) {
      $query->where('sectorId', $sectorId);
      $countQuery->where('sectorId', $sectorId);
    }

    if ($startDate && $endDate) {
      $query->whereBetween('mDate', [$startDate, $endDate]);
      $countQuery->whereBetween('mDate', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
      $countQuery->where('status', $status);
    }


    $totalCount = $countQuery->count();
    $limit = $totalCount > 31 ? 31 : $totalCount;

    $meals = $query->latest()->paginate($limit);

    // Check if any meals found
    if ($meals->isEmpty()) {
      return response()->json([
        'message' => 'No Meal found',
        'data' => [],
        'totalCount' => 0
      ], 200);
    }

    // Use the MealResource to transform the data
    $transformedMeals = MealResource::collection($meals);

    // Return paginated meals transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedMeals,
      'totalCount' => $totalCount
    ], 200);
  }



  public function getDataShamim()
  {
    $ACTION = "meal.read";
    $user = auth()->user()->id;

    $user1 = User::with('role.permissions')->where('id', $user)->first();

    $permissionNames = collect($user1->role)->flatMap(function ($role) {
      return collect($role->permissions)->pluck('name');
    })->unique()->values()->all();

    $permissionNames[] = "meal.read"; // Hardcoded assign, remove in actual code

    if (!in_array($ACTION, $permissionNames)) {
      return response()->json([
        'message' => 'Unauthorized!',
      ], 401);
    }

    $sectorIds = UserManagesSectors::where('userId', $user)->get(['sectorId']);

    if ($sectorIds->isEmpty()) {
      return response()->json([
        'message' => 'No data found!',
        'data' => [],
      ], 200);
    }

    // Authorized query
    $mealData = Meal::whereIn('sectorId', $sectorIds)->get();

    return response()->json([
      'message' => 'Data retrieved successfully!',
      'SectorData' => MealResource::collection($mealData),
      'permissionNames' => $permissionNames,
    ], 200);
  }


  public function store(MealRequest $request)
  {
    $checkData = Meal::where(['sectorId' => $request->sectorId, 'mDate' => $request->mDate])->exists();

    if ($checkData) {
      return response()->json([
        'message' => 'Meal Data already exists!',
      ], 400);
    }

    $lastMeal = DB::table('meals')->latest('id')->first();
    if ($lastMeal) {
      $nextId = $lastMeal->id + 1;
    } else {
      $nextId = 1;
    }

    $meal = Meal::create([
      'mealId' => 'mel-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
      'sectorId' => $request->sectorId,
      'mDate' => $request->mDate,
      'bTotal' => $request->bTotal,
      'lTotal' => $request->lTotal,
      'dTotal' => $request->dTotal,

      'guestBTotal' => $request->guestBTotal,
      'guestLTotal' => $request->guestLTotal,
      'guestDTotal' => $request->guestDTotal,
      'otherMealsCount' => $request->otherMealsCount,


      'crBy' => auth()->id(),
      'mealDetails' => json_encode($request->mealDetails),
      'guestMealDetails' => json_encode($request->guestMealDetails),
      'otherMealsDetails' => json_encode($request->otherMealsDetails),
      'note' => $request->note,
      'status' => 'pending',
    ]);

    return response()->json([
      'message' => 'Meal created successfully!',
      'data' => new MealResource($meal),
    ], 200);
  }


  public function show($id)
  {
    $meal = Meal::find($id);
    if (!$meal) {
      return response()->json(['message' => 'Meal not found'], 404);
    }
    return new MealResource($meal);
  }
  public function update(MealRequest $request, $id)
  {
      $meal = Meal::find($id);

      if (!$meal) {
          return response()->json(['message' => 'Meal not found'], 404);
      }

      $month = Carbon::parse($request->mDate)->format('Y-n'); // Format the date as 2024-8
      $sectorId = $request->sectorId;

      $existingPayroll = DB::table('payrolls')
          ->where('sectorId', $sectorId)
          ->where('month', $month)
          ->exists();

      if ($existingPayroll) {
          return response()->json([
              'message' => 'Meal cannot be updated. Payroll already generated for this month and sector.'
          ], 400);
      }

      $meal->update([
          'sectorId' => $request->sectorId,
          'mDate' => $request->mDate,
          'bTotal' => $request->bTotal,
          'lTotal' => $request->lTotal,
          'dTotal' => $request->dTotal,
          'otherMealsCount' => $request->otherMealsCount,
          'guestBTotal' => $request->guestBTotal,
          'guestLTotal' => $request->guestLTotal,
          'guestDTotal' => $request->guestDTotal,
          'guestMealDetails' => json_encode($request->guestMealDetails),
          'appBy' => auth()->id(),
          'mealDetails' => json_encode($request->mealDetails),
          'otherMealsDetails' => json_encode($request->otherMealsDetails),
          'note' => $request->note,
          'status' => 'pending',
      ]);

      // Return success response
      return response()->json([
          'message' => 'Meal updated successfully',
          'data' => new MealResource($meal),
      ], 200);
  }

  public function searchBySectorIdStartDateEndDate(Request $request)
  {
    $sectorId = $request->sectorId;
    $startDate = $request->startDate;
    $endDate = $request->endDate;

    $meals = Meal::where('sectorId', $sectorId)
      ->whereBetween('created_at', [$startDate, $endDate])
      ->get();

    if ($meals->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    return response()->json([
      'message' => 'Data Get successfully!',
      'data' => MealResource::collection($meals),
    ], 200);
  }


  public function searchByEmployeeIdMonth(Request $request)
  {
    $request->validate([
      'month' => 'required|date_format:Y-m',
      'employeeId' => 'required|numeric',
    ]);

    $month = $request->input('month');
    $employeeId = $request->input('employeeId');

    $meals = Meal::whereMonth('mDate', '=', date('m', strtotime($month)))
      ->whereYear('mDate', '=', date('Y', strtotime($month)))
      ->get();

    if ($meals->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    $getData = [];
    foreach ($meals as $meal) {
      $mealDetails = json_decode($meal->mealDetails, true);

      foreach ($mealDetails as $mealDetail) {
        if ($mealDetail['employeeId'] == $employeeId) {
          $getData[] = $mealDetail;
        }
      }
    }

    if (empty($getData)) {
      return response()->json([
        'message' => 'Data not found for the specified employee on the given date.',
      ], 404);
    }

    return response()->json([
      'message' => 'Successfully Get data.',
      'data' => [
        'employeeId' => $employeeId,
        'month' => Carbon::parse($month)->format('F Y'),
        'mealData' => $getData,
      ],
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    $meal = Meal::find($id);
    $meal->status = $request->status;
    $meal->appBy = auth()->id();
    $meal->update();
    return response()->json([
      'message' => 'Meal Status change successfully',
    ], 200);
  }
  public function destroy($id)
  {
    $meal = Meal::find($id);
    if (!$meal) {
      return response()->json(['message' => 'Meal not found'], 404);
    }
    $meal->delete();
    return response()->json([
      'message' => 'Meal deleted successfully',
    ], 200);
  }

  public function searchBySectorIdAndMonth(Request $request)
  {

    $month = $request->input('month');
    $sectorId = $request->input('sectorId');

    $meals = Meal::where('sectorId', $sectorId)
      ->whereMonth('mDate', '=', date('m', strtotime($month)))
      ->whereYear('mDate', '=', date('Y', strtotime($month)))
      ->get();

    if ($meals->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }
    $empCounts = [];

    foreach ($meals as $meal) {
      $mealDetails = json_decode($meal->mealDetails, true);
      foreach ($mealDetails as $detail) {
        $empId = $detail['empId'];
        $empName = $detail['empName'];
        if (!isset($empCounts[$empId])) {
          $empCounts[$empId] = [
            'empId' => $empId,
            'empName' => $empName,
            'breakfast' => 0,
            'lunch' => 0,
            'dinner' => 0,
            'totalMeals' => 0,
            'mealCost' => 0,
          ];
        }
        $empCounts[$empId]['breakfast'] += intval($detail['breakfast']);
        $empCounts[$empId]['lunch'] += intval($detail['lunch']);
        $empCounts[$empId]['dinner'] += intval($detail['dinner']);
        $empCounts[$empId]['totalMeals'] += intval($detail['breakfast']) + intval($detail['lunch']) + intval($detail['dinner']);
      }
    }

    $empCountsIndexed = array_values($empCounts);
    $totalMeals = array_reduce($empCountsIndexed, function ($carry, $item) {
      return $carry + $item['totalMeals'];
    }, 0);

    $totalBazarCost = Bazar::select('totalAmount')->where('sectorId', $sectorId)
      ->whereMonth('bDate', '=', date('m', strtotime($month)))
      ->whereYear('bDate', '=', date('Y', strtotime($month)))
      ->sum('totalAmount');
    $mealRate = $totalBazarCost / $totalMeals;
    foreach ($empCountsIndexed as &$empCount) {
      $empCount['mealCost'] = number_format($empCount['totalMeals'] * $mealRate, 2);
    }

    return response()->json([
      'message' => 'Successfully Get data.',
      'data' => [
        'sectorId' => $sectorId,
        'month' => Carbon::parse($month)->format('F Y'),
        'totalMeals' => $totalMeals,
        'totalBazarCost' => number_format($totalBazarCost, 2),
        'mealRate' => number_format($mealRate, 2),
        //                'mealData' => $meals,
        'empMealCounts' => $empCountsIndexed,

      ],
    ], 200);
  }

  public function gustMealCostCalculate(Request $request)
  {
    $month = $request->input('month');
    $sectorId = $request->input('sectorId');

    $meals = Meal::where('sectorId', $sectorId)
      ->whereMonth('mDate', '=', date('m', strtotime($month)))
      ->whereYear('mDate', '=', date('Y', strtotime($month)))
      ->get();

    if ($meals->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    $totalGuestMeals = 0;
    $totalCostByGuestType = 0;

    foreach ($meals as $meal) {
      $guestMealDetails = json_decode($meal->guestMealDetails, true); // Decode as array
      foreach ($guestMealDetails as $guestMeal) {
        $type = $guestMeal['guestType'];
        $totalGuestMeals += intval($guestMeal['breakfast']) + intval($guestMeal['lunch']) + intval($guestMeal['dinner']);
      }
    }

    $hrSetting = HrSetting::first();
    $mealRate = $hrSetting->guestMealRate;

    $totalCostByGuestType = $mealRate * $totalGuestMeals;

    return response()->json([
      'message' => 'Successfully Get data.',
      'data' => [
        'sectorId' => $sectorId,
        'month' => Carbon::parse($month)->format('F Y'),
        'guestType' => $type,
        'totalGuestMeals' => strval($totalGuestMeals), // Convert to string
        'totalCostByGuestType' => strval($totalCostByGuestType), // Convert to string
      ],
    ], 200);
  }

  public function getSummaryWithMonth(Request $request)
  {
    try {
      $mealSvc = new \App\Services\MealService();
      $data = $mealSvc->getMealBreakdownByEmployee($request->month, $request->sectorId);

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 500);
    }
  }
  public function getCostSummaryWithMonth(Request $request)
  {
    try {
      $mealSvc = new \App\Services\MealService();
      $data = $mealSvc->getMealCostByEmployee($request->month, $request->sectorId);

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 500);
    }
  }

  public function trackEmployee(Request $request)
  {
    try {
      $mealSvc = new \App\Services\MealService();
      $data = $mealSvc->employeeMealTrack($request->employeeId, $request->startDate, $request->endDate);

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 500);
    }
  }

  public function validateOnLoad(Request $request)
  {
    try {
      $svc = new \App\Services\MealValidationService();
      $sectorId = $request->sectorId;
      $date = $request->mDate;

      // Check if any previous pending attendance exists
      $query1 = Meal::query()
        ->where('mDate', '<', $date)
        ->where('sectorId', $sectorId)
        ->where('status', 'pending');

      $query2 = Meal::query()
        ->where('mDate', '=', $date)
        ->where('sectorId', $sectorId)
        ->whereIn('status', ['approved', 'pending']);

      $hasPrevPending = $query1->exists();
      if ($hasPrevPending) {
        return response()->json([
          'message' => 'Has previous meal pending'
        ], 400);
      }

      $hasToday = $query2->exists();
      if ($hasToday) {
        return response()->json([
          'message' => 'Today\'s meal already exists'
        ], 400);
      }

      $isValid = $svc->validatePreviousDate($sectorId, $date);

      if (!$isValid) {
        return response()->json([
          'message' => 'You cannot create meal for this date!',
          'date' => $request->date
        ], 400);
      }
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }

  public function getDefaultDate(Request $request)
  {
    $svc = new \App\Services\MealValidationService();
    $date = $svc->defaultMealDate($request->sectorId);

    return response()->json([
      'message' => 'Success!',
      'data' => $date
    ], 200);
  }

  public function trackBeforeUpdate29_9(Request $request) {
    try {
      $from = $request->from;
      $to = $request->to;
      $employeeId = $request->employeeId;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\Meal\MealUpdateService();
      $data = $svc->trackWithRange($from, $to, $employeeId, $sectorId);

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }
  public function trackBeforeUpdate1_3_2025(Request $request) {
    try {

        $from = $request->from;
        $to = $request->to;
        $employeeId = $request->employeeId;
        $sectorId = $request->sectorId;

        $fromMonth = Carbon::parse($from)->format('Y-n'); // Format as 2024-8
        $toMonth = Carbon::parse($to)->format('Y-n');     // Format as 2024-8

        $existingPayroll = DB::table('payrolls')
            ->where('sectorId', $sectorId)
            ->where(function ($query) use ($fromMonth, $toMonth) {
                $query->where('month', '>=', $fromMonth)
                      ->where('month', '<=', $toMonth);
            })
            ->exists();
        if ($existingPayroll) {
            return response()->json([
                'message' => 'Meal can\'t be updated. Payroll already generated for the selected month(s).'
            ], 400);
        }

        $svc = new \App\Services\Meal\MealUpdateService();
        $data = $svc->trackWithRange($from, $to, $employeeId, $sectorId);

        return response()->json([
            'message' => 'Success!',
            'data' => $data
        ], 200);

    } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
}
public function trackBeforeUpdate(Request $request) {
    try {
        $from = $request->from;
        $to = $request->to;
        $employeeId = $request->employeeId;
        $sectorId = $request->sectorId;

        $fromDate = Carbon::parse($from);
        $toDate = Carbon::parse($to);

        // Get the first day of the current month
        $firstDayOfCurrentMonth = Carbon::now()->startOfMonth();

        // Get the first day of the previous month
        $firstDayOfPreviousMonth = $firstDayOfCurrentMonth->copy()->subMonth();

        // Allow edits up to the 2nd of the current month
        $allowedEditDate = $firstDayOfCurrentMonth->copy()->addDays(2); // January 3rd

        // Check if the 'from' date falls in the previous month
        $isPreviousMonth = $fromDate->format('Y-n') == $firstDayOfPreviousMonth->format('Y-n');

        // If the current date is after the 2nd, block edits for the previous month

        //Mp month
        // if ($isPreviousMonth && Carbon::now()->greaterThan($allowedEditDate)) {
        //     return response()->json([
        //         'message' => 'Meal can\'t be updated. Previous month\'s data cannot be edited after the 2nd of the current month.'
        //     ], 400);
        // }
        //Mp month

        // Payroll check
        $fromMonth = $fromDate->format('Y-n');
        $toMonth = $toDate->format('Y-n');

        $existingPayroll = DB::table('payrolls')
            ->where('sectorId', $sectorId)
            ->where(function ($query) use ($fromMonth, $toMonth) {
                $query->where('month', '>=', $fromMonth)
                      ->where('month', '<=', $toMonth);
            })
            ->exists();

        if ($existingPayroll) {
            return response()->json([
                'message' => 'Meal can\'t be updated. Payroll already generated for the selected month(s).'
            ], 400);
        }

        // Call Meal Update Service
        $svc = new \App\Services\Meal\MealUpdateService();
        $data = $svc->trackWithRange($from, $to, $employeeId, $sectorId);

        return response()->json([
            'message' => 'Success!',
            'data' => $data
        ], 200);

    } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
}
  public function updateMealIndividually(Request $request) {
    try {
      $svc = new \App\Services\Meal\MealUpdateService();
      $data = $svc->updateMeal($request->payload, $request->employeeId);

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e->getMessage()
      ], 200);
    }
  }

//guest meal details view
public function getGuestMealSummary(Request $request)
{

    $validatedData = $request->validate([
        'start_date' => 'required|date',
        'end_date' => 'required|date',
        'sector_id' => 'required|integer|exists:sectors,id'
    ]);


    $startDate = Carbon::parse($validatedData['start_date'])->format('Y-m-d');
    $endDate = Carbon::parse($validatedData['end_date'])->format('Y-m-d');
    $sectorId = $validatedData['sector_id'];


    $meals = Meal::where('sectorId', $sectorId)
        ->whereBetween('mDate', [$startDate, $endDate])
        ->where('status', 'approved')
        ->whereNotNull('guestMealDetails')
        ->where('guestMealDetails', '!=', 'null')
        ->where('guestMealDetails', '!=', '[]')
        ->get();

    $guestMeals = [];
    $totalMeals = 0;


    foreach ($meals as $meal) {
        if (!is_null($meal->guestMealDetails)) {
            $guestDetails = json_decode($meal->guestMealDetails, true);

            if (is_array($guestDetails)) {
                foreach ($guestDetails as $guest) {
                    $guestMeals[$meal->mDate][] = [
                        'guestId' => $guest['guestId'],
                        'guestName' => $guest['guestName'],
                        'guestType' => $guest['guestType'],
                        'breakfast' => (int)$guest['breakfast'],
                        'lunch' => (int)$guest['lunch'],
                        'dinner' => (int)$guest['dinner'],
                        'note' => isset($guest['note']) ? $guest['note'] : null
                    ];


                    $totalMeals += (int)$guest['breakfast'] + (int)$guest['lunch'] + (int)$guest['dinner'];
                }
            }
        }
    }


    return response()->json([
        'success' => true,
        'data' => [
            'guestMeals' => $guestMeals,
            'totalMeals' => $totalMeals
        ]
    ]);
}

}