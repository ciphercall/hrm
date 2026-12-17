<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LoanPaymentResource;
use App\Http\Resources\LoanResource;
use App\Models\LoanPayment;
use Illuminate\Http\Request;


class LoanPaymentController extends Controller
{
  public function index(Request $request)
  {
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    $employeeId = $request->employeeId ?? null;
    $loanId = $request->loanId ?? null;


    $startDate = $request->input('startDate', $oneYearAgo);
    $endDate = $request->input('endDate', $today);

    $startDate  = $startDate ?? $oneYearAgo;
    $endDate  = $endDate ?? $today;

    $status = $request->status ?? null;

    $query = LoanPayment::query();


    // Filter by employeeId
    if ($employeeId) {
      $query->where('employeeId', $employeeId);
    }

    // Filter by loanId
    if ($loanId) {
      $query->orWhere('loanId', $loanId);
    }

    // Filter by addDate range
    if ($startDate && $endDate) {
      $query->whereBetween('date', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
      $query->where('status', $status);
    }

    // Fetch loan payments with eager loading of related data

    $paymentsData = $query->latest()->get();

    // Check if any loan payments found
    if ($paymentsData->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the LoanPaymentResource to transform the data
    $transformedPayLoans = LoanPaymentResource::collection($paymentsData);

    // Return paginated loan payments transformed with the resource
    return response()->json([
      'message' => 'Success!',
      'data' => $transformedPayLoans
    ], 200);
  }

  public function employeewiseLoanPayment()
  {
    dd('shamim');
  }

  public function store(Request $request)
  {
    // Validate
    $loanPaymentPending = LoanPayment::where('employeeId', $request->employeeId)
      ->where('status', 'pending')
      ->exists();

    if($loanPaymentPending) {
      return response()->json([
        'message' => 'This employee has a loan payment pending!'
      ], 400);
    }

    $paymentData = new LoanPayment();
    $latestLoanPayment = LoanPayment::where('employeeId', $request->employeeId)
      ->where('status', 'approved')
      ->latest()->first();

    $paymentData->employeeId = $request->employeeId;
    $paymentData->amount = $request->amount;
    $paymentData->amountPaidSoFar = $latestLoanPayment ? $latestLoanPayment->amountPaidSoFar + $request->amount : $request->amount;
    $paymentData->loanId = $request->loanId;
    $paymentData->date = $request->date;
    $paymentData->paymentMethod = $request->paymentMethod;
    $paymentData->crBy = auth()->id();
    $paymentData->status = 'approved';
    $paymentData->save();

    return response()->json([
      'message' => 'payment data summited successfully!',
      'data' => new LoanPaymentResource($paymentData),
    ], 200);
  }

  public function update(Request $request, $id)
  {

    $payData = LoanPayment::find($id);
    if (!$payData) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    $latestLoanPayment = LoanPayment::where('employeeId', $request->employeeId)->latest()->first();
    if ($latestLoanPayment) {
      $payData->update([
        'employeeId' => $request->employeeId,
        'amount' => $request->amount,
        'amountPaidSoFar' => $latestLoanPayment->amountPaidSoFar + $request->amount,
        'loanId' => $request->loanId,
        'date' => $request->date,
        'paymentMethod' => $request->paymentMethod,
        'status' => 'pending',
      ]);
    } else {
      $payData->update([
        'employeeId' => $request->employeeId,
        'amount' => $request->amount,
        'amountPaidSoFar' => $request->amountPaidSoFar,
        'loanId' => $request->loanId,
        'date' => $request->date,
        'paymentMethod' => $request->paymentMethod,
        'status' => $request->status,
      ]);
    }
    return response()->json([
      'message' => 'Information updated successfully!',
      'data' => new LoanPaymentResource($payData),
    ], 200);
  }

  public function show($id)
  {
    $payData = LoanPayment::find($id);
    if (!$payData) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    return response()->json([
      'message' => 'Information Get Successfully!',
      'data' => new LoanPaymentResource($payData),
    ], 200);
  }

  public function delete($id)
  {
    $payData = LoanPayment::find($id);
    if (!$payData) {
      return response()->json(['message' => 'Data not found'], 404);
    }
    $payData->delete();
    return response()->json([
      'message' => 'Data deleted Successfully!',
    ], 200);
  }

  // public function updateStatus(Request $request, $id){

  // }

  public function updateStatus(Request $request, $id)
  {
    $payData = LoanPayment::find($id);
    $payData->status = $request->status;
    $payData->appBy = auth()->id();

    $payData->update();
    return response()->json([
      'message' => 'Loan Payment Status change successfully',
    ], 200);
  }

  public function getPaymentWithLoanId(Request $request)
  {
    try {
      $loanId = $request->loanId;

      $paymentQuery = LoanPayment::query()
        ->where('loanId', $loanId)
        ->latest();

      $payment = $paymentQuery->first();

      return response()->json([
        'message' => 'Success!',
        'data' => new LoanPaymentResource($payment)
      ], 200);
    } catch (\Exception $e) {
      return response()->json([
        'message' => 'Internal server error!',
        'error' => $e
      ], 200);
    }
  }
}