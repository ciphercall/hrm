<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IncrementRequest;
use App\Http\Resources\IncrementResource;
use App\Models\EmployeeFacility;
use App\Models\EmployeeFacilityLedger;
use App\Models\Increment;
use App\Models\UserActivity;
use Carbon\Carbon;
use Illuminate\Http\Request;

use App\Http\Resources\EligibleIncrementEmployeeResource;
use App\Services\Increment\EligibleIncrementService;
use Illuminate\Support\Facades\Validator;

class IncrementController extends Controller
{
  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $employeeId = $request->employeeId ?? null;
    $sectorId = $request->sectorId ?? null;
    $currDeg = $request->currDeg ?? null;
    $currSalary = $request->currSalary ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $startDate  = $startDate ?? $oneYearAgo;
    $endDate  = $endDate ?? $today;

    $status = $request->status ?? null;

    $query = Increment::query();

    // Filter by employeeId
    if ($employeeId) {
      $query->where('employeeId', $employeeId);
    }

    //Filter by sectorId
    if ($sectorId) {
      $query->orWhere('sectorId', $sectorId);
    }

    //Filter by currDeg
    if ($currDeg) {
      $query->orWhere('currDeg', $currDeg);
    }

    //Filter by currSalary
    if ($currSalary) {
      $query->orWhere('currSalary', $currSalary);
    }

    // Filter by incDate range
    if ($startDate || $endDate) {
      $query->whereBetween('incDate', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch increments with eager loading of related data
    if ($query) {
      $increments = $query->latest()->paginate(100);
    } else {
      $increments =  Increment::latest()->paginate(100);
    }

    // Check if any increments found
    if ($increments->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the IncrementResource to transform the data
    $transformedIncrements = IncrementResource::collection($increments);

    // Return paginated increments transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedIncrements
    ], 200);
  }


  public function store(IncrementRequest $request)
  {
    $increment = Increment::create([
      'employeeId' => $request->employeeId,
      'currDeg' => $request->currDeg,
      'newDeg' => $request->newDeg,
      'companyId' => $request->companyId,
      'sectorId' => $request->sectorId,
      'incTitle' => $request->incTitle,
      'incDate' => $request->incDate,
      'incNote' => $request->incNote,
      'currSalary' => $request->currSalary,
      'serviceBill' => $request->serviceBill,
      'jDate' => $request->jDate,
      'incAmount' => $request->incAmount,
      'totalSalary' => $request->totalSalary,
      'crBy' => auth()->id(),
      'status' => 'pending',
    ]);
    $userActivity = UserActivity::create([
        'user_id' => auth()->user()->id,
        'module_name' => 'Increment',
        'message' => 'New Increment created successfully',
        'module_details' => json_encode([
            'employeeId' => $increment->employeeId,
            'currDeg' => $increment->currDeg,
            'newDeg' => $increment->newDeg,
            'companyId' => $increment->companyId,
            'sectorId' => $increment->sectorId,
            'incTitle' => $increment->incTitle,
            'incDate' => $increment->incDate,
            'incNote' => $increment->incNote,
            'currSalary' => $increment->currSalary,
            'serviceBill' => $request->serviceBill,
            'jDate' => $request->jDate,
            'incAmount' => $increment->incAmount,
            'totalSalary' => $increment->totalSalary,
        ]),
     ]);
    return response()->json([
      'message' => 'Increment created successfully',
      'data' => new IncrementResource($increment),
    ], 200);
  }


  public function show($id)
  {
    $increment = Increment::find($id);
    if (!$increment) {
      return response()->json(['message' => 'Increment not found'], 404);
    }
    return new IncrementResource($increment);
  }

  public function update(IncrementRequest $request, $id)
  {
    $increment = Increment::find($id);
    if (!$increment) {
      return response()->json(['message' => 'Increment not found'], 404);
    }
    $increment->update([
      'employeeId' => $request->employeeId,
      'currDeg' => $request->currDeg,
      'newDeg' => $request->newDeg,
      'companyId' => $request->companyId,
      'sectorId' => $request->sectorId,
      'incTitle' => $request->incTitle,
      'incDate' => $request->incDate,
      'incNote' => $request->incNote,
      'currSalary' => $request->currSalary,
      'serviceBill' => $request->serviceBill,
      'jDate' => $request->jDate,
      'incAmount' => $request->incAmount,
      'totalSalary' => $request->totalSalary,
      'status' => 'pending',
    ]);
    $userActivity = UserActivity::create([
        'user_id' => auth()->user()->id,
        'module_name' => 'Increment',
        'message' =>'Increment Updated Successfully!',
    ]);
    return response()->json([
      'message' => 'Increment updated successfully',
      'data' => new IncrementResource($increment),
    ], 200);
  }

  public function findLastEmployeeFacilityLedger($employeeId)
  {
    $lastTransferLedger = EmployeeFacilityLedger::where('employeeId', $employeeId)
      ->orderBy('created_at', 'desc')
      ->first();

    return $lastTransferLedger;
  }
//   public function statusUpdate(Request $request, $id)
//   {
//     $increment = Increment::find($id);
//     $increment->status = $request->status;
//     $increment->appBy = auth()->id();
//     $increment->update();

//     $lastTransferLedger = $this->findLastEmployeeFacilityLedger($increment->employeeId);
//     if ($lastTransferLedger) {
//       $lastTransferLedger->update(['status' => 'inactive']);
//     }
//     $empFacility = EmployeeFacility::where('employeeId', $increment->employeeId)->where('status', 'approved')->first();
//       $joiningDate = Carbon::createFromFormat('Y-m-d', $empFacility->jDate);
//       $today = Carbon::today();
//       $elapsedMonths = $joiningDate->diffInMonths($today);

//     // create ledger
//     $ledger = new EmployeeFacilityLedger();
//     $ledger->employeeId = $empFacility->employeeId;
//     $ledger->incrementId =  $increment->id;
//     $ledger->incrementDate = $increment->incDate;
//     $ledger->appBy = auth()->id();
//     $ledger->facilityDetails = json_encode($empFacility);
//     $ledger->status = 'approved';
//     $ledger->save();

//     $food = 700;
//        if ($increment->totalSalary >= 1 && $increment->totalSalary <= 10000) {
//             $medicalAmount = 300;
//         } elseif ($increment->totalSalary >= 10001 && $increment->totalSalary <= 15000) {
//             $medicalAmount = 500;
//         } elseif ($increment->totalSalary >= 15001 && $increment->totalSalary <= 20000) {
//             $medicalAmount = 600;
//         } elseif ($increment->totalSalary >= 20001 && $increment->totalSalary <= 25000) {
//             $medicalAmount = 800;
//         } else {
//             $medicalAmount = 1000;
//         }
//     if ($increment->totalSalary >= 1 && $increment->totalSalary <= 10000){
//         $mdcForWorker = 300;
//         $sumOfFoodMDCWorker = $food + $mdcForWorker;
//         $WorkerHouse = ($increment->totalSalary - $sumOfFoodMDCWorker)/3;
//         $WorkerBasic = $WorkerHouse * 2;
//         if ($elapsedMonths >= 6)
//         {
//             $WPF = $WorkerBasic * 10/100;
//         }else{
//             $WPF = 0;
//         }

//     }elseif ($increment->newDeg == 3){
//         $sumOfFoodMDCSupervisor = $food + $mdcForSupervisor;
//         $supervisorHouse = ($increment->totalSalary - $sumOfFoodMDCSupervisor)/3;
//         $supervisorBasic = $supervisorHouse * 2;
//         if ($elapsedMonths >= 6)
//         {
//             $SPF = $supervisorBasic * 10/100;
//         }else{
//             $SPF = 0;
//         }
//     }else{
//         $mdcForOfficer = 1000;
//         $house = ($increment->totalSalary - $mdcForOfficer)/3;
//         $basic = $house * 2;
//         if ($elapsedMonths >= 6)
//         {
//             $OPF = $basic * 10/100;
//         }else{
//             $OPF = 0;
//         }
//     }

//       if ($increment->newDeg == 2){
//          $WorkerBasic = round($WorkerBasic);
//          $WorkerHouse = round($WorkerHouse);
//          $WPF = round($WPF);
//           $empFacility->basics = $WorkerBasic;
//           $empFacility->houses = $WorkerHouse;
//           $empFacility->medicals = $mdcForWorker;
//           $empFacility->foods = $food;
//           $empFacility->pf = $WPF;
//           $empFacility->designationId = $increment->newDeg;
//           $empFacility->sGross = $increment->totalSalary;
//           $empFacility->update();
//         }elseif($increment->newDeg == 3){

//             $supervisorBasic = round($supervisorBasic);
//             $supervisorHouse = round($supervisorHouse);
//             $SPF = round($SPF);
//           $empFacility->basics = $supervisorBasic;
//           $empFacility->houses = $supervisorHouse;
//           $empFacility->medicals = $mdcForSupervisor;
//           $empFacility->foods = $food;
//           $empFacility->pf = $SPF;
//           $empFacility->designationId = $increment->newDeg;
//           $empFacility->sGross = $increment->totalSalary;
//           $empFacility->update();
//       }else{
//         $basic = round($basic);
//     $house = round($house);
//     $OPF = round($OPF);
//           $empFacility->basics = $basic;
//           $empFacility->houses = $house;
//           $empFacility->medicals = $mdcForOfficer;
//           $empFacility->foods = 0;
//           $empFacility->pf = $OPF;
//           $empFacility->designationId = $increment->newDeg;
//           $empFacility->sGross = $increment->totalSalary;
//           $empFacility->update();
//       }
//     return response()->json([
//       'message' => 'Increment Status change successfully!',
//     ], 200);
//   }
public function statusUpdate(Request $request, $id)
{
    $increment = Increment::find($id);
    $increment->status = $request->status;
    $increment->appBy = auth()->id();
    $increment->update();

    $lastTransferLedger = $this->findLastEmployeeFacilityLedger($increment->employeeId);
    if ($lastTransferLedger) {
        $lastTransferLedger->update(['status' => 'inactive']);
    }

    $empFacility = EmployeeFacility::where('employeeId', $increment->employeeId)
                                   ->where('status', 'approved')
                                   ->first();
    $joiningDate = Carbon::createFromFormat('Y-m-d', $empFacility->jDate);
    $today = Carbon::today();
    $elapsedMonths = $joiningDate->diffInMonths($today);

    // Create ledger
    $ledger = new EmployeeFacilityLedger();
    $ledger->employeeId = $empFacility->employeeId;
    $ledger->incrementId =  $increment->id;
    $ledger->incrementDate = $increment->incDate;
    $ledger->appBy = auth()->id();
    $ledger->facilityDetails = json_encode($empFacility);
    $ledger->status = 'approved';
    $ledger->save();

    // Medical amount calculation
    $medicalAmount = $this->calculateMedicalAmount($increment->totalSalary);
    $food = 700;

    // Salary component calculations
    $components = $this->calculateSalaryComponents($increment->totalSalary, $food, $medicalAmount, $elapsedMonths);

    // Update employee facility
    $empFacility->basics = round($components['basic']);
    $empFacility->houses = round($components['house']);
    $empFacility->medicals = $components['medical'];
    $empFacility->foods = $components['food'];
    // $empFacility->pf = round($components['pf']);
    $empFacility->designationId = $increment->newDeg;
    $empFacility->sGross = $increment->totalSalary;
    $empFacility->serviceBill = $increment->serviceBill;
    $empFacility->update();

    return response()->json([
        'message' => 'Increment Status change successfully!',
    ], 200);
}

private function calculateMedicalAmount($totalSalary)
{
    if ($totalSalary >= 1 && $totalSalary <= 10000) {
        return 300;
    } elseif ($totalSalary >= 10001 && $totalSalary <= 15000) {
        return 500;
    } elseif ($totalSalary >= 15001 && $totalSalary <= 20000) {
        return 600;
    } elseif ($totalSalary >= 20001 && $totalSalary <= 25000) {
        return 800;
    } else {
        return 1000;
    }
}

private function calculateSalaryComponents($totalSalary, $food, $medicalAmount, $elapsedMonths)
{
    if ($totalSalary >= 1 && $totalSalary <= 10000) {
        $mdcForWorker = $medicalAmount;
        $sumOfFoodMDCWorker = $food + $mdcForWorker;
        $WorkerHouse = ($totalSalary - $sumOfFoodMDCWorker) / 3;
        $WorkerBasic = $WorkerHouse * 2;
        $WPF = ($elapsedMonths >= 6) ? $WorkerBasic * 10 / 100 : 0;

        return [
            'basic' => $WorkerBasic,
            'house' => $WorkerHouse,
            'medical' => $mdcForWorker,
            'food' => $food,
            'pf' => $WPF
        ];
    } elseif ($totalSalary >= 10001 && $totalSalary <= 15000) {
        $mdcForSupervisor = $medicalAmount;
        $sumOfFoodMDCSupervisor = $food + $mdcForSupervisor;
        $supervisorHouse = ($totalSalary - $sumOfFoodMDCSupervisor) / 3;
        $supervisorBasic = $supervisorHouse * 2;
        $SPF = ($elapsedMonths >= 6) ? $supervisorBasic * 10 / 100 : 0;

        return [
            'basic' => $supervisorBasic,
            'house' => $supervisorHouse,
            'medical' => $mdcForSupervisor,
            'food' => $food,
            'pf' => $SPF
        ];
    } elseif ($totalSalary >= 15001 && $totalSalary <= 20000) {
        $mdcForSupervisor = $medicalAmount;
        $sumOfFoodMDCSupervisor = $food + $mdcForSupervisor;
        $supervisorHouse = ($totalSalary - $sumOfFoodMDCSupervisor) / 3;
        $supervisorBasic = $supervisorHouse * 2;
        $SPF = ($elapsedMonths >= 6) ? $supervisorBasic * 10 / 100 : 0;

        return [
            'basic' => $supervisorBasic,
            'house' => $supervisorHouse,
            'medical' => $mdcForSupervisor,
            'food' => $food,
            'pf' => $SPF
        ];
    } elseif ($totalSalary >= 20001 && $totalSalary <= 25000) {
        $mdcForSupervisor = $medicalAmount;
        $sumOfFoodMDCSupervisor = $food + $mdcForSupervisor;
        $supervisorHouse = ($totalSalary - $sumOfFoodMDCSupervisor) / 3;
        $supervisorBasic = $supervisorHouse * 2;
        $SPF = ($elapsedMonths >= 6) ? $supervisorBasic * 10 / 100 : 0;

        return [
            'basic' => $supervisorBasic,
            'house' => $supervisorHouse,
            'medical' => $mdcForSupervisor,
            'food' => $food,
            'pf' => $SPF
        ];
    } else {
        $mdcForOfficer = $medicalAmount;
        $house = ($totalSalary - $mdcForOfficer) / 3;
        $basic = $house * 2;
        $OPF = ($elapsedMonths >= 6) ? $basic * 10 / 100 : 0;

        return [
            'basic' => $basic,
            'house' => $house,
            'medical' => $mdcForOfficer,
            'food' => 0,
            'pf' => $OPF
        ];
    }
}


  public function destroy($id)
  {
    $increment = Increment::find($id);
    if (!$increment) {
      return response()->json(['message' => 'Increment not found'], 404);
    }
    $userActivity = UserActivity::create([
        'user_id' => auth()->user()->id,
        'module_name' => 'Increment',
        'message' =>'Increment Deleted Successfully!',
    ]);
    $increment->delete();
    return response()->json([
      'message' => 'Increment deleted successfully',


    ], 200);
  }

  //
  public function eligibleEmployees(Request $request, EligibleIncrementService $service)
{
    $validator = Validator::make($request->all(), [
        'sectorId'  => 'nullable',
        'month'     => 'nullable|integer|min:1|max:12',
        'year'      => 'nullable|integer|min:2000|max:2100',
        'duration'  => 'nullable|integer|min:1|max:24',
        'lastCount' => 'nullable|date',
        'per_page'  => 'nullable|integer|min:1|max:500',
        'status'    => 'nullable|string',
    ]);

    if ($validator->fails()) {
        return response()->json([
            'message' => 'Validation error',
            'errors' => $validator->errors(),
        ], 422);
    }

    $result = $service->getEligibleEmployees($request->all());

    $rows = $result['rows'];
    $meta = $result['meta'];

    $request->attributes->set('lastCountDate', $meta['lastCount']);

    return response()->json([
        'message' => 'Eligible increment employee list',
        'filters' => $meta,
        'totalCount' => $rows->total(),
        'data' => EligibleIncrementEmployeeResource::collection($rows),
        'pagination' => [
            'current_page' => $rows->currentPage(),
            'last_page' => $rows->lastPage(),
            'per_page' => $rows->perPage(),
            'from' => $rows->firstItem(),
            'to' => $rows->lastItem(),
        ],
    ], 200);
}
}