<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeTransferRequest;
use App\Http\Resources\EmployeeTransferResource;
use App\Models\EmployeeFacility;
use App\Models\EmployeeFacilityLedger;
use App\Models\EmployeeTransfer;
use App\Traits\SectorFilter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

use App\Services\EmployeeTransferAttendanceService;

class EmployeeTransferController extends Controller
{
    use SectorFilter;

    public function index000(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $employeeId = $request->employeeId ?? null;
        $sectorId = $request->sectorId ?? null;


        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);


        $startDate = $startDate ?? $oneYearAgo;
        $endDate = $endDate ?? $today;

        $status = $request->status ?? null;

        $query = EmployeeTransfer::query();
        $query = $this->applySectorFilter($query);
        // Filter by employeeId
        if ($employeeId) {
            $query->where('employeeId', $employeeId);
        }

        // Filter by sectorId
        if ($sectorId) {
            $query->where('sectorId', $sectorId);
        }

        // Filter by transferDate range
        if ($startDate || $endDate) {
            $query->whereBetween('transferDate', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch employeetransfers with eager loading of related data
        // if ($query) {
        //   $employeetransfers = $query->latest()->paginate(10);
        // } else {
        //   $employeetransfers =  EmployeeTransfer::latest()->paginate(10);
        // }
        $employeetransfers = $query->latest()->get();


        // Check if any employeetransfers found
        if ($employeetransfers->isEmpty()) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }

        // Use the EmployeeTransferResource to transform the data
        $transformedEmpTransfers = EmployeeTransferResource::collection($employeetransfers);

        // Return paginated employeetransfers transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedEmpTransfers
        ], 200);
    }

    public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        $employeeId = $request->employeeId ?? null;
        $sectorId = $request->sectorId ?? null;


        $startDate = $request->input('startDate', $oneYearAgo);
        $endDate = $request->input('endDate', $today);


        $startDate = $startDate ?? $oneYearAgo;
        $endDate = $endDate ?? $today;

        $status = $request->status ?? null;
        $limit = $request->input('limit', 100);


        $query = EmployeeTransfer::query();
        $query = $this->applySectorFilter($query);
        // Filter by employeeId
        if ($employeeId) {
            $query->where('employeeId', $employeeId);
        }

        // Filter by sectorId
        if ($sectorId) {
            $query->where('sectorId', $sectorId);
        }

        // Filter by transferDate range
        if ($startDate || $endDate) {
            $query->whereBetween('transferDate', [$startDate, $endDate]);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch employeetransfers with eager loading of related data
        // if ($query) {
        //   $employeetransfers = $query->latest()->paginate(10);
        // } else {
        //   $employeetransfers =  EmployeeTransfer::latest()->paginate(10);
        // }

        // $employeetransfers = $query->latest()->get();

        $employeetransfers = $query->latest()
            ->paginate($limit);


        // Check if any employeetransfers found
        // if ($employeetransfers->isEmpty()) {
        //     return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        // }


        // Return paginated employeetransfers transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => EmployeeTransferResource::collection($employeetransfers),
            'meta' => [
                'current_page' => $employeetransfers->currentPage(),
                'last_page'    => $employeetransfers->lastPage(),
                'per_page'     => $employeetransfers->perPage(),
                'total'        => $employeetransfers->total(),
            ]
        ], 200);
    }

    public function store(EmployeeTransferRequest $request)
    {
        $employeetransfer = EmployeeTransfer::create([
            'companyId' => $request->companyId,
            'employeeId' => $request->employeeId,
            'departmentId' => $request->departmentId,
            'designationId' => $request->designationId,
            'sectorId' => $request->sectorId,
            'shiftId' => $request->shiftId,
            'transferDate' => $request->transferDate,
            'crBy' => auth()->id(),
            'description' => $request->description,
            'status' => 'pending',
        ]);
        return response()->json([
            'message' => 'EmployeeTransfer created successfully',
            'data' => new EmployeeTransferResource($employeetransfer),
        ], 200);
    }

    public function findLastEmployeeFacilityLedger($employeeId)
    {
        $lastTransferLedger = EmployeeFacilityLedger::where('employeeId', $employeeId)
            ->orderBy('created_at', 'desc')
            ->first();

        return $lastTransferLedger;
    }

    public function statusUpdateOLD(Request $request, $id)
    {
        DB::beginTransaction();
        try {
            $employeetransfer = EmployeeTransfer::find($id);
            $employeetransfer->status = $request->status;
            $employeetransfer->appBy = auth()->id();
            $employeetransfer->update();

            if (strtolower($request->status) != 'approved') {
                return response()->json([
                    'message' => 'Employee transfer status updated successfully!',
                ], 200);
            }

            // This has nothing to do with it anymore
            // $lastTransferLedger = $this->findLastEmployeeFacilityLedger($employeetransfer->employeeId);

            // if ($lastTransferLedger) {
            //   $lastTransferLedger->update(['status' => 'inactive']);
            // }

            $empId = $employeetransfer->employeeId;

            $empFacility = EmployeeFacility::where('employeeId', $empId)->where('status', 'approved')->first();

            if ($empFacility) {
                // Create ledger
                $ledger = new EmployeeFacilityLedger();
                $ledger->employeeId = $empFacility->employeeId;
                $ledger->transferId = $employeetransfer->id;
                $ledger->transferDate = $employeetransfer->updated_at;
                $ledger->crBy = auth()->id();
                $ledger->facilityDetails = json_encode($empFacility);
                $ledger->status = 'approved'; // status has no usefulness now
                $ledger->save();

                $empFacility->companyId = $employeetransfer->companyId;
                $empFacility->sectorId = $employeetransfer->sectorId;
                $empFacility->departmentId = $employeetransfer->departmentId;
                $empFacility->designationId = $employeetransfer->designationId;
                $empFacility->shiftId = $employeetransfer->shiftId;
                $empFacility->update();
            }
            // Commit the transaction
            DB::commit();

            return response()->json([
                'message' => 'EmployeeTransfer Status change successfully',
            ], 200);
        } catch (\Exception $e) {
            // Rollback the transaction if an exception occurs
            DB::rollBack();

            // Handle the exception as needed
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function statusUpdate(Request $request, $id, EmployeeTransferAttendanceService $svc)
    {
        $request->validate([
            'status' => 'required|string|max:20',
        ]);

        try {
            return DB::transaction(function () use ($request, $id, $svc) {

                $transfer = EmployeeTransfer::lockForUpdate()->findOrFail($id);

                $transfer->status = $request->status;
                $transfer->appBy  = auth()->id();
                $transfer->save();

                // ✅ not approved -> only status update, no side effects
                if (strtolower((string)$transfer->status) !== 'approved') {
                    return response()->json([
                        'message' => 'Employee transfer status updated successfully!',
                    ], 200);
                }

                $empId = (int)$transfer->employeeId;

                $empFacility = EmployeeFacility::where('employeeId', $empId)
                    ->where('status', 'approved')
                    ->lockForUpdate()
                    ->first();

                if ($empFacility) {
                    // ✅ ledger snapshot
                    EmployeeFacilityLedger::create([
                        'employeeId'      => $empFacility->employeeId,
                        'transferId'      => $transfer->id,
                        'transferDate'    => $transfer->transferDate ?? now(), // ✅ prefer transferDate
                        'crBy'            => auth()->id(),
                        'facilityDetails' => json_encode($empFacility),
                        'status'          => 'approved',
                    ]);

                    // ✅ update current facility
                    $empFacility->companyId     = $transfer->companyId;
                    $empFacility->sectorId      = $transfer->sectorId;
                    $empFacility->departmentId  = $transfer->departmentId;
                    $empFacility->designationId = $transfer->designationId;
                    $empFacility->shiftId       = $transfer->shiftId;
                    $empFacility->save();
                }

                // ✅ move current month attendance (NEW + OLD)
                $svc->rebindCurrentMonthByTransfer($transfer, true, true, 'header_overlap');


                return response()->json([
                    'message' => 'EmployeeTransfer approved & attendance rebinding done',
                ], 200);
            });
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function show($id)
    {
        $employeetransfer = EmployeeTransfer::find($id);
        if (!$employeetransfer) {
            return response()->json(['message' => 'EmployeeTransfer not found'], 404);
        }
        return new EmployeeTransferResource($employeetransfer);
    }

    public function update(EmployeeTransferRequest $request, $id)
    {
        $employeetransfer = EmployeeTransfer::find($id);
        if (!$employeetransfer) {
            return response()->json(['message' => 'Employee Transfer not found'], 404);
        }
        $employeetransfer->update([
            'companyId' => $request->companyId,
            'employeeId' => $request->employeeId,
            'departmentId' => $request->departmentId,
            'designationId' => $request->designationId,
            'sectorId' => $request->sectorId,
            'shiftId' => $request->shiftId,
            'transferDate' => $request->transferDate,
            'appBy' => auth()->id(),
            'description' => $request->description,
            'status' => 'pending'
        ]);
        return response()->json([
            'message' => 'EmployeeTransfer updated successfully',
            'data' => new EmployeeTransferResource($employeetransfer),
        ], 200);
    }

    public function destroy($id)
    {
        $employeetransfer = EmployeeTransfer::find($id);
        if (!$employeetransfer) {
            return response()->json(['message' => 'EmployeeTransfer not found'], 404);
        }
        $employeetransfer->delete();
        return response()->json([
            'message' => 'EmployeeTransfer deleted successfully',
        ], 200);
    }
}
