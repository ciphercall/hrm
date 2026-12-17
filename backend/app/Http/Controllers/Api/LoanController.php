<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoanRequest;
use App\Http\Resources\LoanResource;
use App\Models\Loan;
use App\Models\UserActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LoanController extends Controller
{
  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $loanId = $request->loanId ?? null;
    $employeeId = $request->employeeId ?? null;
    $loanType = $request->loanType ?? null;

    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $status = $request->status ?? null;

    $query = Loan::query();


    // Filter by loanId
    if ($loanId) {
      $query->where('loanId', 'LIKE', '%' . $loanId . '%');
    }
    // Filter by employeeId
    if ($employeeId) {
      $query->orWhere('employeeId', $employeeId);
    }
    // Filter by loanType
    if ($loanType) {
      $query->orWhere('loanType', $loanType);
    }

    // Filter by loanAddDate range
    if ($startDate && $endDate) {
      $query->whereBetween('loanAddDate', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch loans with eager loading of related data
    $loans = $query->latest()->get();


    // Check if any loans found
    if ($loans->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the LoanResource to transform the data
    $transformedLoans = LoanResource::collection($loans);

    // Return paginated loans transformed with the resource
    return response()->json([
      'message' => 'Loan Success!',
      'data' => $transformedLoans
    ], 200);
  }

  public function employeewiseLoan()
  {
    $employeeLoans = Loan::with('employee')
      ->selectRaw('employeeId,loanId, SUM(amount) as amount')
      ->groupBy('employeeId', 'loanId')
      ->get()
      ->map(function ($item) {
        return [
          'loanId' => $item->loanId,
          'employeeId' => $item->employeeId,
          'amount' => $item->amount,
          'employee' => [
            'id' => $item->employee->id,
            'emp_id' => $item->employee->emp_id,
            'first_name' => $item->employee->first_name,
            'last_name' => $item->employee->last_name,
          ],
        ];
      });
    $totalemployeeLoans = Loan::selectRaw('employeeId, SUM(amount) as total_loan_amount')
      ->groupBy('employeeId')
      ->get()
      ->map(function ($item) {
        return [
          'employeeId' => $item->employeeId,
          'totalLoanAmount' => $item->total_loan_amount,
        ];
      });

    return response()->json([
      'loan Details' =>  $employeeLoans,
      'Employee Wise Total loan Amount' =>  $totalemployeeLoans,
    ], 200);
  }

  public function store(LoanRequest $request)
  {
    $lastLoan = DB::table('loans')->latest('id')->first();

    if ($lastLoan) {
      $nextId = $lastLoan->id + 1;
    } else {
      $nextId = 1;
    }

    $loan = Loan::create([
      'loanId' => 'lon-' . str_pad($nextId, 3, '0', STR_PAD_LEFT),
      'employeeId' => $request->employeeId,
      'loanAddDate' => $request->loanAddDate,
      'loanApproveDate' => $request->loanApproveDate,
      'loanType' => $request->loanType,
      'amount' => $request->amount,
      'interestPercentage' => $request->interestPercentage,
      'installmentCount' => $request->installmentCount,
      'deadlineDate' => $request->deadlineDate,
      'installmentAmount' => $request->installmentAmount,
      'installmentType' => $request->installmentType,
      'crBy' => auth()->id(),
      'note' => $request->note,
      'status' => 'pending',
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Loan',
      'message' => 'New Loan created successfully',
      'module_details' => json_encode([
        'employeeId' => $loan->employeeId,
        'loanAddDate' => $loan->loanAddDate,
        'loanType' => $loan->loanType,
        'amount' => $loan->amount,
        'interestPercentage' => $loan->interestPercentage,
        'installmentPeriod' => $loan->installmentPeriod,
        'installmentAmount' => $loan->installmentAmount,
        'installmentType' => $loan->installmentType,
        'note' => $loan->note,
      ]),
    ]);
    return response()->json([
      'message' => 'Loan created successfully',
      'data' => new LoanResource($loan),
    ], 200);
  }


  public function show($id)
  {
    $loan = Loan::find($id);
    if (!$loan) {
      return response()->json(['message' => 'Loan not found'], 404);
    }
    return new LoanResource($loan);
  }

  public function getLoansWithEmployeeId(Request $request)
  {
    try {
      $employeeId = $request->employeeId;
      $loans = Loan::query()
        ->where('employeeId', $employeeId)
        ->whereIn('status', ['approved', 'ongoing'])
        ->get();

      $transformedLoans = LoanResource::collection($loans);

      // Return paginated loans transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => $transformedLoans
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 200);
    }
  }


  public function update(LoanRequest $request, $id)
  {
    $loan = Loan::find($id);
    if (!$loan) {
      return response()->json(['message' => 'Loan not found'], 404);
    }
    $loan->update([
      'employeeId' => $request->employeeId,
      'loanAddDate' => $request->loanAddDate,
      'loanApproveDate' => $request->loanApproveDate,
      'loanType' => $request->loanType,
      'amount' => $request->amount,
      'interestPercentage' => $request->interestPercentage,
      'installmentCount' => $request->installmentCount,
      'deadlineDate' => $request->deadlineDate,
      'installmentAmount' => $request->installmentAmount,
      'installmentType' => $request->installmentType,
      'note' => $request->note,
      'appBy' => auth()->user()->id,
      'status' => 'pending',
    ]);
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Loan',
      'message' => 'Loan Updated Successfully!',
    ]);
    return response()->json([
      'message' => 'Loan updated successfully',
      'data' => new LoanResource($loan),
    ], 200);
  }

  public function statusUpdate(Request $request, $id)
  {
    $loan = Loan::find($id);
    $loan->status = $request->status;
    $loan->loanApproveDate = $request->loanApproveDate;
    $loan->appBy = auth()->id();

    $loan->update();
    return response()->json([
      'message' => 'Loan Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $loan = Loan::find($id);
    if (!$loan) {
      return response()->json(['message' => 'Loan not found'], 404);
    }
    $userActivity = UserActivity::create([
      'user_id' => auth()->user()->id,
      'module_name' => 'Loan',
      'message' => 'Loan Deleted Successfully!',
    ]);
    $loan->delete();
    return response()->json([
      'message' => 'Loan deleted successfully',
    ], 200);
  }

  public function phpSucks ($id) {
    $svc = new \App\Services\Payroll\LoanService();
    $data = $svc->phpSucks($id);

    return response()->json([
      'data' => $data,
    ], 200);
  }
}
