<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MessDepositRequest;
use App\Http\Resources\MessDepositResource;
use App\Models\MessDeposit;
use App\Models\UserActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class MessDepositController extends Controller
{

  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $messDepositId = $request->messDepositId ?? null;
    $employeeId = $request->employeeId ?? null;
    $departmentId = $request->departmentId ?? null;
    $sectorId = $request->sectorId ?? null;


    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);


    $status = $request->status ?? null;

    $query = MessDeposit::query();

    // Filter by messDepositId
    if ($messDepositId) {
      $query->where('messDepositId', 'LIKE', '%' . $messDepositId . '%');
    }

    // Filter by employeeId
    if ($employeeId) {
      $query->orWhere('employeeId', $employeeId);
    }

    // Filter by departmentId
    if ($departmentId) {
      $query->orWhere('departmentId', $departmentId);
    }

    // Filter by sectorId
    if ($sectorId) {
      $query->orWhere('sectorId', $sectorId);
    }

    // Filter by tDate range
    if ($startDate && $endDate) {
      $query->whereBetween('tDate', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch messdeposits with eager loading of related data
    // if ($query) {
    //   $messdeposits = $query->latest()->paginate(10);
    // } else {
    //   $messdeposits =  MessDeposit::latest()->paginate(10);
    // }

    $messdeposits = $query->latest()->get();

    // Check if any messdeposits found
    if ($messdeposits->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the MessDepositResource to transform the data
    $transformedMessDeposits = MessDepositResource::collection($messdeposits);

    // Return paginated messdeposits transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedMessDeposits
    ], 200);
  }


  public function store(MessDepositRequest $request)
  {
    $lastMessDeposit = DB::table('mess_deposits')->latest('id')->first();

    if ($lastMessDeposit) {
      $nextId = $lastMessDeposit->id + 1;
    } else {
      $nextId = 1;
    }

    // Validation block
    // Pending deposit
    $lastPending = MessDeposit::query()
      ->where('employeeId', $request->employeeId)
      ->where('status', 'pending')
      ->latest()
      ->first();

    if ($lastPending) {
      return response()->json([
        'message' => 'This user has a pending deposit!'
      ], 400);
    }

    $lastApproved = MessDeposit::query()
      ->where('employeeId', $request->employeeId)
      ->whereIn('status', ['Approved', 'approved'])
      ->latest()
      ->first();

    $currentTotal = $lastApproved ? $lastApproved->totalDepAmount : 0;
    $newTotal = $currentTotal + $request->dAmount;

    if (strtolower($request->tType) == 'deposit') {
      if ($newTotal > 2400) {
        $canDeposit = 2400 - $currentTotal;
        return response()->json([
          'message' => 'You cannot deposit more than ' . $canDeposit . ' taka now',
        ], 400);
      }
    } else if (strtolower($request->tType) == 'withdraw') {
      if ($currentTotal < abs($request->dAmount)) {
        return response()->json([
          'message' => 'Insufficient balance! Current balance is ' . $currentTotal . ' taka',
        ], 400);
      }
    }

    $messdeposit = MessDeposit::create([
      'messDepositId' => 'mdp-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
      'departmentId' => $request->departmentId,
      'employeeId' => $request->employeeId,
      'sectorId' => $request->sectorId,
      'tType' => $request->tType,
      'dAmount' => $request->dAmount,
      'tDate' => $request->tDate,
      'crBy' => auth()->id(),
      'note' => $request->note,
      'status' => 'pending',
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'MessDeposit',
      'message' => 'New MessDeposit created successfully',
      'module_details' => json_encode([
        'departmentId' => $messdeposit->departmentId,
        'employeeId' => $messdeposit->employeeId,
        'sectorId' => $messdeposit->sectorId,
        'tType' => $messdeposit->tType,
        'dAmount' => $messdeposit->dAmount,
        'tDate' => $messdeposit->tDate,
      ]),
    ]);

    return response()->json([
      'message' => 'MessDeposit created successfully',
      'data' => new MessDepositResource($messdeposit),
    ], 200);
  }


  public function show($id)
  {
    $messdeposit = MessDeposit::find($id);
    if (!$messdeposit) {
      return response()->json(['message' => 'MessDeposit not found'], 404);
    }
    return new MessDepositResource($messdeposit);
  }


  public function update(MessDepositRequest $request, $id)
  {
    $messDeposit  = MessDeposit::find($id);
    if (!$messDeposit) {
      return response()->json(['message' => 'MessDeposit not found'], 404);
    }
    $messDeposit->update([
      'departmentId' => $request->departmentId,
      'employeeId' => $request->employeeId,
      'sectorId' => $request->sectorId,
      'tType' => $request->tType,
      'dAmount' => $request->dAmount,
      'tDate' => $request->tDate,
      'note' => $request->note,
      'status' => $request->status,
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'MessDeposit',
      'message' => 'MessDeposit Updated Successfully!',
    ]);
    return response()->json([
      'message' => 'MessDeposit updated successfully',
      'data' => new MessDepositResource($messDeposit),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    $messDeposit = MessDeposit::find($id);

    if ($messDeposit->status == 'approved') {
      return response()->json([
        'message' => 'Mess deposit is already approved!',
      ], 400);
    }

    if ($request->status == 'approved') {
      $lastApprovedDeposit = MessDeposit::query()
        ->where('employeeId', $messDeposit->employeeId)
        ->where('status', 'approved')
        ->latest()
        ->first();

      $totalDepAmount = 0;

      $totalDepAmount = $lastApprovedDeposit ?
        $lastApprovedDeposit->totalDepAmount + $messDeposit->dAmount : $messDeposit->dAmount;

      $messDeposit->status = $request->status;
      $messDeposit->totalDepAmount = $totalDepAmount;
      $messDeposit->appBy = auth()->id();
    } else {
      $messDeposit->status = $request->status;
      $messDeposit->appBy = auth()->id();
    }

    $messDeposit->update();
    return response()->json([
      'message' => 'Messdeposit Status change successfully',
    ], 200);
  }


  public function destroy($id)
  {
    $messdeposit = MessDeposit::find($id);
    if (!$messdeposit) {
      return response()->json(['message' => 'MessDeposit not found'], 404);
    }
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'MessDeposit',
      'message' => 'MessDeposit Deleted Successfully!',
    ]);
    $messdeposit->delete();
    return response()->json([
      'message' => 'MessDeposit deleted successfully',
    ], 200);
  }

  public function getMessDepositByEmployeeId(Request $request)
  {
    try {
      $messDeposit = MessDeposit::query()
        ->where('employeeId', $request->employeeId)
        ->where('status', $request->status ?? 'approved')
        ->latest()
        ->first();



      return response()->json([
        'message' => 'Success!',
        'data' => $messDeposit ? new MessDepositResource($messDeposit) : null,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Something went wrong!', 500);
    }
  }

  ///
 
public function bulkUpdateStatus(Request $request)
{
    $updates = $request->all();

    // Validate request structure
    if (!is_array($updates) || !array_is_list($updates) || empty($updates)) {
        return response()->json([
            'message' => 'At least one deposit is required.',
        ], 422);
    }

    // Normalize status
    foreach ($updates as $key => $item) {
        if (
            is_array($item) &&
            isset($item['status']) &&
            is_string($item['status'])
        ) {
            $updates[$key]['status'] = strtolower(
                trim($item['status'])
            );
        }
    }

    // Validation
    $validator = Validator::make($updates, [
        '*.id' => [
            'required',
            'integer',
            'distinct',
        ],
        '*.status' => [
            'required',
            'string',
            Rule::in(['pending', 'approved', 'declined']),
        ],
    ]);

    if ($validator->fails()) {
        return response()->json([
            'message' => 'Validation failed',
            'errors' => $validator->errors(),
        ], 422);
    }

    try {

        $result = DB::transaction(function () use ($updates) {

            $ids = collect($updates)->pluck('id')->all();

            // Lock all selected deposits
            $deposits = MessDeposit::whereIn('id', $ids)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            // Check missing deposits
            $missingIds = array_values(
                array_diff($ids, $deposits->keys()->all())
            );

            if (!empty($missingIds)) {
                return [
                    'success' => false,
                    'status_code' => 404,
                    'message' => 'Some deposit IDs were not found.',
                    'missing_ids' => $missingIds,
                ];
            }

            // Same logic as single statusUpdate()
            // Already approved deposits cannot be updated
            foreach ($updates as $item) {

                $messDeposit = $deposits->get($item['id']);

                if ($messDeposit->status == 'approved') {
                    return [
                        'success' => false,
                        'status_code' => 400,
                        'message' => 'Mess deposit is already approved!',
                        'deposit_id' => $messDeposit->id,
                    ];
                }
            }

            $updated = [];

            foreach ($updates as $item) {

                $messDeposit = $deposits->get($item['id']);

                $status = $item['status'];

                // Same approval logic as single method
                if ($status == 'approved') {

                    $lastApprovedDeposit = MessDeposit::query()
                        ->where('employeeId', $messDeposit->employeeId)
                        ->where('status', 'approved')
                        ->latest()
                        ->first();

                    $totalDepAmount = 0;

                    $totalDepAmount = $lastApprovedDeposit
                        ? $lastApprovedDeposit->totalDepAmount
                            + $messDeposit->dAmount
                        : $messDeposit->dAmount;

                    $messDeposit->status = $status;

                    $messDeposit->totalDepAmount = $totalDepAmount;

                    $messDeposit->appBy = auth()->id();

                } else {

                    // Same non-approved logic as single method
                    $messDeposit->status = $status;

                    $messDeposit->appBy = auth()->id();
                }

                $messDeposit->update();

                $updated[] = [
                    'id' => $messDeposit->id,
                    'messDepositId' => $messDeposit->messDepositId,
                    'employeeId' => $messDeposit->employeeId,
                    'status' => $messDeposit->status,
                    'dAmount' => $messDeposit->dAmount,
                    'totalDepAmount' => $messDeposit->totalDepAmount,
                    'appBy' => $messDeposit->appBy,
                ];
            }

            return [
                'success' => true,
                'updated' => $updated,
            ];

        });

        if (!$result['success']) {
            return response()->json([
                'message' => $result['message'],
                'deposit_id' => $result['deposit_id'] ?? null,
                'missing_ids' => $result['missing_ids'] ?? [],
            ], $result['status_code']);
        }

        return response()->json([
            'message' => 'Messdeposit Status change successfully',
            'updated_count' => count($result['updated']),
            'data' => $result['updated'],
        ], 200);

    } catch (\Throwable $e) {

        report($e);

        return response()->json([
            'message' => 'Failed to update deposit statuses.',
        ], 500);
    }
}




}