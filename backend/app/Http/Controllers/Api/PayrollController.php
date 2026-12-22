<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PayrollRequest;
use App\Http\Resources\PayrollResource;
use App\Models\Payroll;
use App\Pcns\Events as PcnsEvents;
use App\Pcns\Outbox as PcnsOutbox;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpParser\Node\Stmt\TryCatch;

class PayrollController extends Controller
{
  public function indexold(Request $request)
  {
    // $oneYearAgo = now()->subYear()->format('Y-m-d');
    // $today = today()->format('Y-m-d');

    $employeeId = $request->employeeId ?? null;
    $sectorId = $request->sectorId ?? null;
    $serviceBill = $request->serviceBill ?? null;

    // $startDate = $request->input('startDate', $oneYearAgo);
    // $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;

    $query = Payroll::query();

    // Filter by employeeId
    if ($employeeId) {
      $query->where('employeeId', $employeeId);
    }

    // Filter by sectorId
    if ($sectorId) {
      $query->orWhere('sectorId', $sectorId);
    }

    // Filter by serviceBill
    if ($serviceBill) {
      $query->orWhere('serviceBill', $serviceBill);
    }


    // // Filter by date range
    // if ($startDate || $endDate) {
    //   $query->whereBetween('created_at', [$startDate, $endDate]);
    // }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch payrolls with eager loading of related data
    // if ($query) {
    //   $payrolls = $query->latest()->paginate(10);
    // } else {
    //   $payrolls =  Payroll::latest()->paginate(10);
    // }
    $payrolls = $query->latest()->get();

    // Check if any increments found
    if ($payrolls->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the IncrementResource to transform the data
    $transformedPayrolls = PayrollResource::collection($payrolls);

    // Return paginated payrolls transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedPayrolls
    ], 200);
  }
 public function index(Request $request)
  {
      $employeeId = $request->employeeId;
      $sectorId = $request->sectorId;
      $month = $request->month;
      $serviceBill = $request->serviceBill;
      $status = $request->status;
      $limit = $request->input('limit', 100);

      $query = Payroll::query();

      // Apply filters
      if ($employeeId) {
          $query->where('employeeId', $employeeId);
      }

      if ($sectorId) {
          $query->where('sectorId', $sectorId);
      }
      if ($month) {
        $query->where('month', $month);
        }
      if ($serviceBill) {
          $query->where('serviceBill', $serviceBill);
      }

      if ($status) {
          $query->where('status', $status);
      }

      // Eager load if relationships are used in the resource
      $query->with(['employee', 'sector']); // only if these are used in the resource

      // Paginate instead of loading all data
    //   $payrolls = $query->latest()->paginate(100);

      $payrolls = $query->latest()
      ->paginate($limit);

    //   if ($payrolls->isEmpty()) {
    //       return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    //   }

      return response()->json([
          'message' => 'Success!',
          'data' => PayrollResource::collection($payrolls),
          'meta' => [
            'current_page' => $payrolls->currentPage(),
            'last_page'    => $payrolls->lastPage(),
            'per_page'     => $payrolls->perPage(),
            'total'        => $payrolls->total(),
        ]
      ], 200);
  }
  public function store(PayrollRequest $request)
  {
    try {
      $payroll = new Payroll();
      $payroll->fill($request->all());
      $payroll->crBy = auth()->id();
      $payroll->status = 'pending';
      $payroll->save();
      return response()->json([
        'message' => 'Payroll created successfully',
        'data' => new PayrollResource($payroll),
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }


  public function show($id)
  {
    $payroll = Payroll::find($id);
    if (!$payroll) {
      return response()->json(['message' => 'Payroll not found'], 404);
    }
    return new PayrollResource($payroll);
  }


  public function update(PayrollRequest $request, $id)
  {
    try {
      $payroll = Payroll::find($id);
      if (!$payroll) {
        return $this->sendError('Payroll not found.');
      }
      $payroll->fill($request->all());
      $payroll->status='pending';
      $payroll->save();
      // $payroll->fill($request->all());
      return response()->json([
        'message' => 'Payroll Updated successfully',
        'data' => new PayrollResource($payroll),
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function statusUpdate(Request $request, $id)
  {
    $payroll = Payroll::find($id);
    $payroll->status = $request->status;
    $payroll->appBy = auth()->id();

    // The PCNS outbox row commits or rolls back together with the payroll row.
    DB::transaction(function () use ($payroll) {
      $payroll->update();
      if (strtolower((string) $payroll->status) === 'approved') {
        $record = PcnsEvents::payroll($payroll->id);
        if ($record) {
          PcnsOutbox::emit(PcnsEvents::app().'.payroll.approved', $record);
        }
      }
    });
    return response()->json([
      'message' => 'Payroll Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $payroll = Payroll::find($id);
    if (!$payroll) {
      return response()->json(['message' => 'Payroll not found'], 404);
    }
    $payroll->delete();
    return response()->json([
      'message' => 'Payroll deleted successfully',
    ], 200);
  }

  public function createPayroll(Request $request)
  {
    try {
      $data = null;

      $month = $request->month;
      $sectorId = $request->sectorId;

      if(!$month || !$sectorId) {
        return response()->json([
          'message' => 'Parameters missing!',
        ], 400);
      }

      $svc = new \App\Services\Payroll\PayrollService();
      $data = $svc->execute($month, $sectorId);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function dbEntry(Request $request) {
    try {
      $data = null;

      $payroll = $request->payroll;
      $sectorId = $request->sectorId;
      $month = $request->month;

      $svc = new \App\Services\Payroll\PayrollService();
      $data = $svc->makeDBEntries($payroll, $sectorId, $month);

      if(isset($data['errors'])) {
        return response()->json([
          'message' => 'Validation error!',
          'data' => $data,
        ], 400);
      }

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

public function sectorMonthSummaryold(Request $request) {
    try {
      $month = $request->month;
      $sectorId = $request->sectorId;
      $svc = new \App\Services\Payroll\PayrollReadService();
      $data = $svc->payrollSummary($month, $sectorId);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }
  public function sectorMonthSummary(Request $request)
{
    try {
        $month    = $request->input('month');    // e.g. "2024-11" OR "11"
        $year     = $request->input('year');     // e.g. 2024
        $sectorId = $request->input('sectorId');

        $svc  = new \App\Services\Payroll\PayrollReadService();
        $data = $svc->payrollSummary($month, $sectorId, $year);

        return response()->json(['data' => $data], 200);

    } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
}

  public function getPayrollsWith(Request $request) {
    try {
      $month = $request->month;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\Payroll\PayrollReadService();
      $data = $svc->getPayrollsWith($month, $sectorId);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function updatePayrolls(Request $request) {
    try {
      $payrolls = $request->payrolls;

      $svc = new \App\Services\Payroll\PayrollWriteService();
      $data = $svc->updatePayrolls($payrolls);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function updatePayrollsStatusold(Request $request) {
    try {
      $status = $request->status;
      $month = $request->month;
      $sectorId = $request->sectorId;

      $svc = new \App\Services\Payroll\PayrollService();
      $data = $svc->approvePayroll($month, $sectorId, $status);

      return response()->json([
        'data' => $data,
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }
  public function updatePayrollsStatus(Request $request)
  {
      try {
          $status   = $request->status;
          $sectorId = $request->sectorId;

          // Convert 2026-01 → 2026-1
          $month = null;
          if ($request->month) {
              $month = \Carbon\Carbon::createFromFormat('Y-m', $request->month)->format('Y-n');
          }

          $svc = new \App\Services\Payroll\PayrollService();
          $data = $svc->approvePayroll($month, $sectorId, $status);

          // Bulk approval announces every approved payroll row (bounded so one
          // sector-wide approval cannot flood the outbox).
          if (strtolower((string) $status) === 'approved' && $month) {
              $ids = Payroll::where('month', $month)
                  ->where('sectorId', $sectorId)
                  ->where('status', 'approved')
                  ->orderBy('id')
                  ->pluck('id');
              $limit = max(1, (int) config('pcns.bulk_emit_limit', 200));
              if ($ids->count() > $limit) {
                  \Illuminate\Support\Facades\Log::warning('PCNS bulk payroll notify truncated', [
                      'month' => $month,
                      'sectorId' => $sectorId,
                      'total' => $ids->count(),
                      'limit' => $limit,
                  ]);
                  $ids = $ids->take($limit);
              }
              DB::transaction(function () use ($ids) {
                  foreach ($ids as $payrollId) {
                      $record = PcnsEvents::payroll($payrollId);
                      if ($record) {
                          PcnsOutbox::emit(PcnsEvents::app().'.payroll.approved', $record);
                      }
                  }
              });
          }

          return response()->json([
              'data' => $data,
          ], 200);

      } catch (\Exception $e) {
          return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
      }
  }
}