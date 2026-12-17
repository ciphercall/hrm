<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BonusRequest;
use App\Http\Resources\BonusResource;
use App\Http\Resources\EmployeeFacilityResource;
use App\Models\Bonus;
use App\Services\Bonus\BonusService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Traits\SectorFilter;

class BonusController extends Controller
{
    protected $bonusService;
    use SectorFilter; // Use the SectorFilter trait

    public function __construct(BonusService $bonusService)
    {
        $this->bonusService = $bonusService;
    }

    ///old index
    public function index000(Request $request)
    {

      $startDate = $request->startDate ?? now()->subMonth()->format('Y-m-d');
      $endDate = $request->endDate ?? now()->format('Y-m-d');
      $employeeId = $request->employeeId ?? null;
      $sectorId = $request->sectorId ?? null;
      $bonus_category = $request->bonus_category ?? null;
      $bonus_type = $request->bonus_type ?? null;

      $status = $request->status ?? null;

      //$query = Bonus::query();
      $query = Bonus::with(['employee', 'sector']);

      // Filter by employeeId
      if ($employeeId) {
        $query->where('employeeId', $employeeId);
      }

      // Filter by sectorId
      if ($sectorId) {
        $query->orWhere('sectorId', $sectorId);
      }

       // Filter by bonus_category
       if ($bonus_category) {
        $query->orWhere('bonus_category', $bonus_category);
      }

      // Filter by bonus_type
        if ($bonus_type) {
            $query->orWhere('bonus_type', $bonus_type);
        }
       //filter date
       if ($startDate && $endDate) {
        $query->whereBetween('bonus_date', [$startDate, $endDate]);
    }

      // Filter by status
      if ($status) {
        $query->where('status', $status);
      }

      //$bonus = $query->latest()->get();
      $bonus = Bonus::with(['employee', 'sector'])->latest()->get();

    // if ($query) {
    //     $bonus = $query->latest()->paginate(100);
    //   } else {
    //     $bonus =  Bonus::latest()->paginate(100);
    //   }

      //dd($bonus);

      // Check if any increments found
      if ($bonus->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
      }

      // Use the bonusResource to transform the data
      $transformedBonus = BonusResource::collection($bonus);

      // Return paginated payrolls transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => $transformedBonus
      ], 200);
    }

    ///old index

public function index(Request $request)
{
   //$startDate = $request->startDate ?? now()->subYear()->format('Y-m-d');
   $startDate = $request->startDate ?? now()->startOfYear()->format('Y-m-d');
   $endDate = $request->endDate ?? now()->format('Y-m-d');
    $employeeId = $request->employeeId ?? null;
    $sectorId = $request->sectorId ?? null;
    $bonus_category = $request->bonus_category ?? null;
    $bonus_type = $request->bonus_type ?? null;
    $status = $request->status ?? null;

    $query = Bonus::with(['employee', 'sector']);

    // Filter by employeeId
    if ($employeeId) {
        $query->where('employeeId', $employeeId);
    }

    // Filter by sectorId
    if ($sectorId) {
        $query->where('sectorId', $sectorId);
    }

    // Filter by bonus_category
    if ($bonus_category) {
        $query->where('bonus_category', $bonus_category);
    }

    // Filter by bonus_type
    if ($bonus_type) {
        $query->where('bonus_type', $bonus_type);
    }

    // Filter by date range
    if ($startDate && $endDate) {
        $query->whereBetween('bonus_date', [
            $startDate,
            $endDate
        ]);
    }

    // Filter by status
    if ($status) {
        $query->where('status', $status);
    }

    // Execute filtered query
    //$bonus = $query->latest()->get();

    // Fetch bonus with pagination
    $bonus = $query->latest()->orderByDesc('id')->paginate(200);


    // Check if any bonus records found
    if ($bonus->isEmpty()) {
        return response()->json([
            'success' => true,
            'data' => [],
            //'meta' => ['total' => 0]
            'meta' => ['total' => $bonus->total()]
        ], 200);
    }

    // Transform bonus data
    $transformedBonus = BonusResource::collection($bonus);

    return response()->json([
        'message' => 'Success!',
        'data' => $transformedBonus,
          'meta' => [
            'total' => $bonus->total(),
            'current_page' => $bonus->currentPage(),
            'last_page' => $bonus->lastPage(),
            'per_page' => $bonus->perPage(),
        ]
    ], 200);
}


    public function show($id)
    {
        $bonus = Bonus::find($id);
        if (!$bonus) {
            return response()->json(['message' => 'bonus not found'], 404);
        }
        return response()->json($bonus);
     }

    public function update(BonusRequest $request, Bonus $bonus)
    {
        $validated = $request->validated();
        $bonus->update($validated);
        return response()->json($bonus);
    }

    public function destroy( $id)
    {
        $bonus = Bonus::find($id);
        if (!$bonus) {
            return response()->json(['message' => 'Bonus not found'], 404);
        }
        $bonus->delete();
        return response()->json([
            'message' => 'Bonus deleted successfully',
        ],200);
    }

/**
     * Populate employees based on sector, duration type, and duration value.
     */

     public function populateEmployeesForBonusOLD(Request $request, BonusService $bonusService)
     {
         $request->validate([
             'sectorId' => 'required|integer',
             'durationType' => 'required|string|in:days,months,years',
             'durationValue' => 'required|integer|min:1'
         ]);

         $sectorId = $request->input('sectorId');
         $durationType = $request->input('durationType');
         $durationValue = $request->input('durationValue');

         try {
             $employees = $bonusService->populateEmployees($sectorId, $durationType, $durationValue);

             return response()->json([
                 'message' => 'Employees loaded successfully',
                 'data' => EmployeeFacilityResource::collection($employees)
             ], 200);
         } catch (\Exception $e) {
             return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
         }
     }
     public function populateEmployeesForBonus(Request $request, BonusService $bonusService)
     {
         $request->validate([
             'sectorId' => 'required|integer',
             'durationType' => 'required|string|in:days,months,years',
             'durationValue' => 'required|integer|min:1',
             'referenceDate' => 'nullable|date' // নতুন ফিল্ড যোগ করা হলো
         ]);

         $sectorId = $request->input('sectorId');
         $durationType = $request->input('durationType');
         $durationValue = $request->input('durationValue');
         $referenceDate = $request->input('referenceDate'); // নতুন ইনপুট

         try {
             $employees = $bonusService->populateEmployees($sectorId, $durationType, $durationValue, $referenceDate);

             return response()->json([
                 'message' => 'Employees loaded successfully',
                 'data' => EmployeeFacilityResource::collection($employees)
             ], 200);
         } catch (\Exception $e) {
             return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
         }
     }

     /**
      * Store or update bonus data for employees.
      */
     public function storeOrUpdateBonus(Request $request, BonusService $bonusService)
 {
     $request->validate([
         'sectorId' => 'required|integer',
         'bonusType' => 'required|string|in:flat,percentage',
         'amount' => 'required|numeric|min:0',
         'bonusName' => 'required|string',
         'bonusCategory' => 'required|string',
         'bonusDate' => 'required|date',
         'employeeData' => 'required|array',
         'employeeData.*.employeeId' => 'required|integer',
         'employeeData.*.sGross' => 'nullable|string',
         'employeeData.*.basics' => 'nullable|string',
         'employeeData.*.calculatedBonus' => 'required|numeric',
     ]);

     $sectorId = $request->input('sectorId');
     $bonusType = $request->input('bonusType');
     $amount = $request->input('amount');
     $bonusName = $request->input('bonusName');
     $bonusCategory = $request->input('bonusCategory');
     $bonusDate = $request->input('bonusDate');
     $employeeData = $request->input('employeeData');

     try {
         $message = $bonusService->storeOrUpdateBonus($sectorId, $bonusType, $amount, $bonusName,$bonusCategory,$bonusDate, $employeeData);

         return response()->json([
             'message' => $message
         ], 200);
     } catch (\Exception $e) {
         return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
     }
 }
///
public function bonusSummaryOLD(Request $request) {
    try {
        $bonusSums = DB::table('bonuses')
            ->join('sectors', 'bonuses.sectorId', '=', 'sectors.id')
            ->groupBy(
                'bonuses.sectorId',
                'sectors.name',
                'bonus_name',
                'bonus_type',
                'bonus_category',
                'bonus_date',
                'bonuses.status'
            )
            ->select(
                'bonuses.sectorId',
                'sectors.name as sectorName',
                'bonus_name',
                'bonus_type',
                'bonus_category',
                'bonus_date',
                'bonuses.status',
                DB::raw('SUM(amount) as total_amount')
            )
            ->orderBy('bonus_date')
            ->get();
            $query = $this->applySectorFilter($bonusSums, 'bonuses.sectorId');

        return response()->json([
            'data' => $query,
        ], 200);
    } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
}
public function bonusSummary(Request $request) {
    try {
        // Start query builder
        $query = DB::table('bonuses')
            ->join('sectors', 'bonuses.sectorId', '=', 'sectors.id')
            ->groupBy(
                'bonuses.sectorId',
                'sectors.name',
                'bonus_name',
                'bonus_type',
                'bonus_category',
                'bonus_date',
                'bonuses.status'
            )
            ->select(
                'bonuses.sectorId',
                'sectors.name as sectorName',
                'bonus_name',
                'bonus_type',
                'bonus_category',
                'bonus_date',
                'bonuses.status',
                DB::raw('SUM(amount) as total_amount')
            );

        // ✅ Apply sector filter before fetching data
        $query = $this->applySectorFilter($query, 'bonuses.sectorId');

        // Execute query
        $bonusSums = $query->orderBy('bonus_date')->get();

        return response()->json([
            'data' => $bonusSums,
        ], 200);

    } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
}

public function getBonusSumView(Request $request) {
    try {
      $bonus_date = $request->bonus_date;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\Bonus\BonusService();

      $data = $svc->getBonusSumView($bonus_date, $sectorId);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }


  public function updateBonusStatus(Request $request) {
    try {
      $status = $request->status;
      $bonus_date = $request->bonus_date;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\Bonus\BonusService();
      $data = $svc->approveBonus($bonus_date, $sectorId, $status);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  //Bonus Summaries delete
  public function deleteBonusSum(Request $request) {
    $bonus_date = $request->get('bonus_date');
    $sectorId = $request->get('sectorId');

    $query = Bonus::query();

    if ($bonus_date) {
        $query->where('bonus_date', $bonus_date);
    }

    if ($sectorId) {
        $query->where('sectorId', $sectorId);
    }

    $deleted = $query->delete();

    if ($deleted) {
        return response()->json(['message' => 'Bonus summaries deleted successfully.'], 200);
    } else {
        return response()->json(['message' => 'No records found to delete.'], 404);
    }
}

}
