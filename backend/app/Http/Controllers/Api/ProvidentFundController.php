<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProvidentFundRequest;
use App\Http\Resources\ProvidentFundResource;
use App\Models\Employee;
use App\Models\ProvidentFund;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProvidentFundController extends Controller
{

public function index(Request $request)
{
    $oneMonthAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $employeeId = $request->employeeId ?? null;
    $pfAmountTotal = $request->pfAmountTotal ?? null;

    $startDate = $request->input('startDate', $oneMonthAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;

    $query = ProvidentFund::query();

    if ($employeeId) {
        $query->where('employeeId', $employeeId);
    }
    if ($pfAmountTotal) {
        $query->where('pfAmountTotal', $pfAmountTotal);
    }
    if ($startDate && $endDate) {
        $query->whereBetween('created_at', [$startDate, $endDate]);
    }
    if ($status) {
        $query->where('status', $status);
    }

    // $providentfunds = $query->latest()->paginate(10);
    $providentfunds = $query->latest()->get();

    if ($providentfunds->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    $transformedProvidentFunds = ProvidentFundResource::collection($providentfunds);
    return response()->json([
        'message' => 'Success!',
        'data' => $transformedProvidentFunds
    ], 200);
}

  public function employeeWisePF()
  {
    $data = ProvidentFund::all();
    $employeeWisePF = [];
    foreach ($data as $entry) {
      if (!isset($employeeWisePF[$entry->employeeId])) {
        $employeeWisePF[$entry->employeeId] = 0;
      }
      $employeeWisePF[$entry->employeeId] += $entry->percentPf;
    }
    $formattedData = [];
    foreach ($employeeWisePF as $employeeId => $totalPercentPf) {
      $employee = Employee::find($employeeId);
      $employeeName = $employee ? $employee->last_name . ' ' . $employee->first_name : 'Unknown';
      $emp_id  = $employee ? $employee->emp_id : 'null';
      $formattedData[] = [
        'employeeId' => $employeeId,
        'emp_id' => $emp_id,
        'employeeName' => $employeeName,
        'totalPercentPf' => $totalPercentPf,
      ];
    }
    $response = [
      'message' => 'Success!',
      'data' => $formattedData,
    ];
    return response()->json($response, 200);
  }


  public function store(ProvidentFundRequest $request)
  {
    $lastProvidentFund = DB::table('provident_funds')->latest('id')->first();

    if ($lastProvidentFund) {
      $nextId = $lastProvidentFund->id + 1;
    } else {
      $nextId = 1;
    }
    $providentfund = ProvidentFund::create([
      'providentFundId' => 'pvf-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
      'employeeId' => $request->employeeId,
      'doj' => $request->doj,
      'startDate' => $request->startDate,
      'addDate' => $request->addDate,
      'basicSalary' => $request->basicSalary,
      'grossSalary' => $request->grossSalary,
      'percentPf' => $request->percentPf,
      'wDraw' => $request->wDraw,
      'crBy' => auth()->id(),
      'status' => 'approved',
    ]);
    return response()->json([
      'message' => 'ProvidentFund created successfully',
      'data' => new ProvidentFundResource($providentfund),
    ], 200);
  }


  public function show($id)
  {
    $providentfund = ProvidentFund::find($id);
    if (!$providentfund) {
      return response()->json(['message' => 'ProvidentFund not found'], 404);
    }
    return new ProvidentFundResource($providentfund);
  }


  public function update(ProvidentFundRequest $request, $id)
  {
    $providentfund = ProvidentFund::find($id);
    if (!$providentfund) {
      return response()->json(['message' => 'ProvidentFund not found'], 404);
    }
    $providentfund->update([
      'employeeId' => $request->employeeId,
      'doj' => $request->doj,
      'startDate' => $request->startDate,
      'addDate' => $request->addDate,
      'basicSalary' => $request->basicSalary,
      'grossSalary' => $request->grossSalary,
      'percentPf' => $request->percentPf,
      'wDraw' => $request->wDraw,
      'status' => 'pending',
    ]);
    return response()->json([
      'message' => 'PFManagement updated successfully',
      'data' => new ProvidentFundResource($providentfund),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    $providentfund = ProvidentFund::find($id);
    $providentfund->appBy = auth()->id();
    $providentfund->status = $request->status;
    $providentfund->update();
    return response()->json([
      'message' => 'ProvidentFund Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $providentfund = ProvidentFund::find($id);
    if (!$providentfund) {
      return response()->json(['message' => 'ProvidentFund not found'], 404);
    }
    $providentfund->delete();
    return response()->json([
      'message' => 'ProvidentFund deleted successfully',
    ], 200);
  }

  public function withdrawProvidentFund(Request $request)
  {
    try {
      // Validation
      $data = ProvidentFund::query()
        ->where('employeeId', $request->employeeId)
        ->latest()
        ->first();

      $sum = 0;

      $sum = $data->pfAmountTotal + $data->pfInterestTotal + $data->openingBalance + $data->openingBalanceInterest;

      if ($sum <= 0) {
        return response()->json([
          'message' => 'Cannot withdraw!'
        ], 400);
      }

      $withdraw = new ProvidentFund();

      $withdraw->employeeId = $request->employeeId;
      $withdraw->month = $request->month;
      $withdraw->crBy = auth()->id();
      $withdraw->addDate = $request->wdrDate;
      $withdraw->wdrDate = $request->wdrDate;
      $withdraw->monthlyPfAmount = 0;
      $withdraw->monthlyPfInterest = 0;
      $withdraw->pfAmountTotal = 0;
      $withdraw->pfInterestTotal = 0;
      $withdraw->closingBalance = $request->closingBalance;
      $withdraw->closingBalanceProfit = $request->closingBalanceProfit;
      $withdraw->closingBalanceWithProfit = $request->closingBalanceWithProfit;

      $withdraw->save();

      return response()->json([
        'message' => 'Success!',
        'data' => $withdraw
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 500);
    }
  }

  public function pfWithEmployee(Request $request)
  {
    try {
      $data = ProvidentFund::query()
        ->where('employeeId', $request->employeeId)
        ->latest()
        ->first();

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

  public function closeProvidentFund(Request $request) {
    try {
      $fromMonth = $request->fromMonth; 
      $toMonth = $request->toMonth; 
      $interestRate = $request->interestRate; 

      $svc = new \App\Services\Payroll\ProvidentFundService();
      $data = $svc->closeProvidentFund($interestRate, $fromMonth, $toMonth); 

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function getClosingRange(Request $request) {
    try {
      $svc = new \App\Services\ProvidentFundValidationService; 
      $data = $svc->getDefaultDate(); 

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch(\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 500);
    }
  }
}