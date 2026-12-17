<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ContractualPaymentLedger;
use App\Http\Requests\ContractualPaymentLedgerRequest;
use App\Http\Resources\ContractualPaymentLedgerResource;
use App\Services\ContractWorker\PaymentValidationService;
use App\Models\ContractPaymentDetails;
use App\Models\ContractWorkerMealAttendance;
use App\Models\PaymentLedgerHasSector;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ContractualPaymentLedgerController extends Controller
{
  //   public function index()
  //   {
  //     $conpayledgers = ContractualPaymentLedger::latest()->get();

  //     // TODO each ledger has many sectors with a hasMany table

  //     if ($conpayledgers->isEmpty()) {
  //       return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
  //     }
  //     return ContractualPaymentLedgerResource::collection($conpayledgers);
  //   }

  public function index(Request $request)
  {
    $startDate = $request->startDate ?? now()->subMonth()->format('Y-m-d');
    $endDate = $request->endDate ?? now()->format('Y-m-d');

    $sectorId = $request->sectorId ?? null;
    $workerType = $request->workerType ?? null;
    $status = $request->status ?? null;

    $query = ContractualPaymentLedger::query();

    if ($sectorId) {
        $query->whereHas('sectors', function ($q) use ($sectorId) {
            $q->where('sectorId', $sectorId);
        });
    }

    if ($workerType) {
      $query->orWhere('workerType', $workerType);
    }

    // if ($startDate && $endDate) {
    //   $query->whereBetween('billingDate', [$startDate, $endDate]);
    // }

    if ($startDate && $endDate) {
        $query->where(function($q) use ($startDate, $endDate) {
            $q->where(function($q2) use ($startDate, $endDate) {
                $q2->where('workStartDate', '>=', $startDate)
                   ->where('workStartDate', '<=', $endDate);
            })
            ->orWhere(function($q2) use ($startDate, $endDate) {
                $q2->where('workEndDate', '>=', $startDate)
                   ->where('workEndDate', '<=', $endDate);
            })
            ->orWhere(function($q2) use ($startDate, $endDate) {
                $q2->where('workStartDate', '<=', $startDate)
                   ->where('workEndDate', '>=', $endDate);
            });
        });
    }

    if ($status) {
      $query->where('status', $status);
    }

    $conpayledgers = $query->latest()->get();

    // TODO each ledger has many sectors with a hasMany table

    if ($conpayledgers->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }
    return ContractualPaymentLedgerResource::collection($conpayledgers);
  }


//   public function store(ContractualPaymentLedgerRequest $request)
//   {
//     $conpayledger = new ContractualPaymentLedger();

//     $totalPayment = 0;
//     $totalMealCost = 0;
//     $totalOthersPayable = 0;
//     $totalOthersReceivable = 0;
//     $totalNetPayable = 0;


//     foreach ($request->get('contract_payment_details', []) as $detail) {
//       $totalPayment += doubleval($detail['totalPayment']);
//       $totalMealCost += doubleval($detail['mealCost']);
//       $totalOthersPayable += doubleval($detail['othersPayable']);
//       $totalOthersReceivable += doubleval($detail['othersReceivable']);
//       $totalNetPayable += doubleval($detail['adjustedPayable']);
//     }

//     // return response()->json([
//     //   'message' => 'Sum!',
//     //   'data' => [
//     //     'tp' => $totalPayment,
//     //     'tmc' => $totalMealCost,
//     //     'top' => $totalOthersPayable,
//     //     'tor' => $totalOthersReceivable,
//     //     'tnp' => $totalNetPayable
//     //   ],
//     // ], 200);

//     $conpayledger->fill([
//       'billingDate' => $request->input('billingDate'),
//       'workStartDate' => $request->input('workStartDate'),
//       'workEndDate' => $request->input('workEndDate'),
//       'workerType' => $request->input('workerType'),
//       'totalPayment' => $totalPayment,
//       'totalMealCost' => $totalMealCost,
//       'totalOthersPayable' => $totalOthersPayable,
//       'totalOthersReceivable' => $totalOthersReceivable,
//       'totalNetPayable' => $totalNetPayable
//     ]);
//     $conpayledger->save();

//     foreach ($request->get('sectorIds', []) as $sectorId) {
//       $legderHasSector = new PaymentLedgerHasSector();
//       $legderHasSector->ledgerId = $conpayledger->id;
//       $legderHasSector->sectorId = $sectorId;
//       $legderHasSector->save();
//     }

//     // Prepare data for contract payment details
//     $detailsData = [];
//     foreach ($request->get('contract_payment_details', []) as $detail) {
//       $detailsData[] = [
//         'conWorkerId' => $detail['workerId'],
//         'ledgerId' => $conpayledger->id,
//         'workingDays' => floatval($detail['workingDays']),
//         'amount' => $detail['totalPayment'],
//         'mealAmount' => $detail['mealCost'],
//         'othersPayable' => $detail['othersPayable'],
//         'othersReceivable' => $detail['othersReceivable'],
//         'netPayable' => $detail['adjustedPayable']
//       ];
//     }

//     // Create contract payment details
//     foreach ($detailsData as $detail) {
//       ContractPaymentDetails::create($detail);
//     }

//     return response()->json([
//       'message' => 'Success!',
//       'data' => new ContractualPaymentLedgerResource($conpayledger),
//     ], 201);
//   }

public function store(ContractualPaymentLedgerRequest $request)
{
    $conpayledger = new ContractualPaymentLedger();

    $totalPayment = 0;
    $totalMealCost = 0;
    $totalOthersPayable = 0;
    $totalOthersReceivable = 0;
    $totalNetPayable = 0;

    foreach ($request->get('contract_payment_details', []) as $detail) {
        $totalPayment += floatval($detail['totalPayment']);
        $totalMealCost += floatval($detail['mealCost']);
        $totalOthersPayable += floatval($detail['othersPayable']);
        $totalOthersReceivable += floatval($detail['othersReceivable']);
        $totalNetPayable += floatval($detail['adjustedPayable']);
    }

    $conpayledger->fill([
        'billingDate' => $request->input('billingDate'),
        'workStartDate' => $request->input('workStartDate'),
        'workEndDate' => $request->input('workEndDate'),
        'workerType' => $request->input('workerType'),
        'totalPayment' => $totalPayment,
        'totalMealCost' => $totalMealCost,
        'totalOthersPayable' => $totalOthersPayable,
        'totalOthersReceivable' => $totalOthersReceivable,
        'totalNetPayable' => $totalNetPayable
    ]);
    $conpayledger->save();

    foreach ($request->get('sectorIds', []) as $sectorId) {
        $legderHasSector = new PaymentLedgerHasSector();
        $legderHasSector->ledgerId = $conpayledger->id;
        $legderHasSector->sectorId = $sectorId;
        $legderHasSector->save();
    }

    $detailsData = [];
    foreach ($request->get('contract_payment_details', []) as $detail) {
        Log::info('Original workingDays value:', ['workingDays' => $detail['workingDays']]);
        $workingDays = floatval($detail['workingDays']);
        Log::info('Converted workingDays value:', ['workingDays' => $workingDays]);

        $detailsData[] = [
            'conWorkerId' => $detail['workerId'],
            'ledgerId' => $conpayledger->id,
            'workingDays' => $workingDays,
            'amount' => floatval($detail['totalPayment']),
            'mealAmount' => floatval($detail['mealCost']),
            'othersPayable' => floatval($detail['othersPayable']),
            'othersReceivable' => floatval($detail['othersReceivable']),
            'netPayable' => floatval($detail['adjustedPayable'])
        ];
    }

    foreach ($detailsData as $detail) {
        ContractPaymentDetails::create($detail);
    }

    return response()->json([
        'message' => 'Success!',
        'data' => new ContractualPaymentLedgerResource($conpayledger),
    ], 201);
}

  public function show($id)
  {
    $conpayledger = ContractualPaymentLedger::with(['paymentDetails'])->find($id);
    if (!$conpayledger) {
      return response()->json(['message' => 'Contractual Payment Ledgers not found'], 404);
    }
    return new ContractualPaymentLedgerResource($conpayledger, true);
  }


  public function update(ContractualPaymentLedgerRequest $request, $id)
  {
    try {
      $conpayledger = ContractualPaymentLedger::find($id);
      if (!$conpayledger) {
        return $this->sendError('Contractual Payment Ledger not found.');
      }

      $totalPayment = 0;
      $totalMealCost = 0;
      $totalOthersPayable = 0;
      $totalOthersReceivable = 0;
      $totalNetPayable = 0;


      foreach ($request->get('contract_payment_details', []) as $detail) {
        $totalPayment += $detail['totalPayment'];
        $totalMealCost += $detail['mealCost'];
        $totalOthersPayable += $detail['othersPayable'];
        $totalOthersReceivable += $detail['othersReceivable'];
        $totalNetPayable += $detail['adjustedPayable'];
      }

      foreach ($request->get('sectorIds', []) as $sectorId) {
        $legderHasSector = PaymentLedgerHasSector::query()
          ->where('sectorId', $sectorId)
          ->where('ledgerId', $id);

        if ($legderHasSector) {
        } else {
          $legderHasSector = new PaymentLedgerHasSector();
          $legderHasSector->sectorId = $sectorId;
          $legderHasSector->ledgerId = $id;
          $legderHasSector->save();
        }
      }

      $conpayledger->fill([
        'billingDate' => $request->input('billingDate'),
        'workStartDate' => $request->input('workStartDate'),
        'workEndDate' => $request->input('workEndDate'),
        'workerType' => $request->input('workerType'),
        'totalPayment' => $totalPayment,
        'totalMealCost' => $totalMealCost,
        'totalOthersPayable' => $totalOthersPayable,
        'totalOthersReceivable' => $totalOthersReceivable,
        'totalNetPayable' => $totalNetPayable
      ]);

      $conpayledger->save();

      // Update contract payment details
      foreach ($request->get('contract_payment_details', []) as $detail) {
        // Find the existing detail by conWorkerId and ledgerId
        $existingDetail = ContractPaymentDetails::where('conWorkerId', $detail['workerId'])
          ->where('ledgerId', $conpayledger->id)
          ->first();

        if ($existingDetail) {
          // Update the existing detail
          $existingDetail->update([
            'workingDays' => $detail['workingDays'],
            'amount' => $detail['totalPayment'],
            'mealAmount' => $detail['mealCost'],
            'othersPayable' => $detail['othersPayable'],
            'othersReceivable' => $detail['othersReceivable'],
            'netPayable' => $detail['adjustedPayable']
          ]);
        } else {
          ContractPaymentDetails::create([
            'conWorkerId' => $detail['workerId'],
            'ledgerId' => $conpayledger->id,
            'workingDays' => $detail['workingDays'],
            'amount' => $detail['totalPayment'],
            'mealAmount' => $detail['mealCost'],
            'othersPayable' => $detail['othersPayable'],
            'othersReceivable' => $detail['othersReceivable'],
            'netPayable' => $detail['adjustedpayable']
          ]);
        }
      }

      return response()->json([
        'message' => 'Contractual Payment Ledgers Updated successfully',
        'data' => new ContractualPaymentLedgerResource($conpayledger),
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function statusUpdate(Request $request, $id)
  {
    try {
      $status = $request->status;

      $ledger = ContractualPaymentLedger::with(['paymentDetails', 'sectors'])->find($id);

      $ledger->status = $status;

      $start = $ledger->workStartDate;
      $end = $ledger->workEndDate;
      $authId = auth()->id();

      if ($status == 'approved') {
        $attendances = ContractWorkerMealAttendance::whereBetween('cwDate', [$start, $end])
          ->whereIn('sectorId', $ledger->sectors->pluck('id'))
          ->where('status', 'approved')
          ->get();


        DB::table('contract_worker_meal_attendances')
          ->whereIn('id', $attendances->pluck('id'))
          ->update([
            'paymentStatus' => 'paid',
            'appBy' => $authId,
          ]);
      }

      $ledger->save();

      return response()->json([
        'message' => 'Success!',
        'data' => $ledger
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }

//   public function destroy($id)
//   {
//     $conpayledger = ContractualPaymentLedger::withCount('contractPaymentDetails')->find($id);

//     if (!$conpayledger) {
//       return response()->json(['message' => 'Contractual Payment Ledgers not found'], 404);
//     }

//     // Check if there are any related ContractPaymentDetails
//     if ($conpayledger->contract_payment_details_count > 0) {
//       // Delete all related ContractPaymentDetails
//       $conpayledger->contractPaymentDetails()->delete();
//     }

//     // Now safely delete the ContractualPaymentLedger
//     $conpayledger->delete();

//     return response()->json([
//       'message' => 'Contractual Payment Ledgers deleted successfully',
//     ], 200);
//   }

// changing destroy
public function destroy($id)
{
    $conpayledger = ContractualPaymentLedger::withCount('paymentDetails')->find($id);

    if (!$conpayledger) {
        return response()->json(['message' => 'Contractual Payment Ledger not found'], 404);
    }

    if ($conpayledger->status === 'approved') {
        return response()->json(['message' => 'Cannot delete an approved Contractual Payment Ledger'], 403);
    }

    if ($conpayledger->payment_details_count > 0) {
        $conpayledger->paymentDetails()->delete();
    }

    $conpayledger->delete();

    return response()->json(['message' => 'Contractual Payment Ledger deleted successfully'], 200);
}

//

//   public function generatePayment(Request $request)
//   {
//     try {
//       $dateFrom = $request->dateFrom ?? null;
//       $dateTo = $request->dateTo ?? null;
//       $workerType = $request->workerType ?? null;
//       $sectorIds = $request->sectorIds ?? [];

//       $validationService = new \App\Services\ContractWorker\PaymentValidationService();
//       $messages = $validationService->validateCreation($dateFrom, $dateTo, $sectorIds, $workerType);

//       $len = count($messages);
//       if ($len > 0) {
//         return response()->json([
//           'message' => 'Suceess!',
//           'data' => $messages
//         ], 400);
//       }

//       $svc = new \App\Services\WorkerPayment\PaymentService();
//       $data = $svc->execute($dateFrom, $dateTo, $sectorIds, $workerType);

//       return response()->json([
//         'message' => 'Suceess!',
//         'data' => $data
//       ], 200);
//     } catch (\Exception $e) {
//       return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
//     }
//   }

public function generatePayment(Request $request)
{
  try {
    $dateFrom = $request->input('dateFrom');
    $dateTo = $request->input('dateTo');
    $workerType = $request->input('workerType');
    $sectorIds = $request->input('sectorIds', []);

    $validationService = new \App\Services\ContractWorker\PaymentValidationService();
    $messages = $validationService->validateCreation($dateFrom, $dateTo, $sectorIds, $workerType);

    if (!empty($messages)) {
      return response()->json([
        'message' => 'Validation failed!',
        'data' => $messages
      ], 400);
    }

    $svc = new \App\Services\WorkerPayment\PaymentService();
    $data = $svc->execute($dateFrom, $dateTo, $sectorIds, $workerType);

    return response()->json([
      'message' => 'Success!',
      'data' => $data
    ], 200);
  } catch (\Exception $e) {
    Log::error('Error generating payment: ' . $e->getMessage());
    return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
  }
}

  public function getSectorSummary(Request $request)
  {
    try {
      $dateFrom = $request->dateFrom;
      $dateTo = $request->dateTo;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\WorkerPayment\SectorSummary();
      $data = $svc->getSummary($dateFrom, $dateTo, $sectorId);

      return response()->json([
        'message' => 'Suceess!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Internal server error!', 500);
    }
  }
}