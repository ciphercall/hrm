<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\BankListRequest;
use App\Http\Resources\BankListResource;
use App\Models\BankList;
use App\Models\BankPayrollManageSectors;
use Illuminate\Http\Request;
use App\Exports\BankListExport;
use App\Imports\BankListImport;
use Illuminate\Validation\ValidationException;

use Maatwebsite\Excel\Facades\Excel;
use App\Models\Payroll;
use Illuminate\Support\Facades\DB;

class BankListController extends Controller
{
   public function index(Request $request)
   {

      $employeeId = $request->employeeId ?? null;
      $bankName = $request->bankName ?? null;
      $accountNo = $request->accountNo ?? null;
      $status = $request->status ?? null;

      $query = BankList::query();

      // Filter by employeeId
      if ($employeeId) {
        $query->where('employeeId', $employeeId);
      }

      // Filter by bankName
      if ($bankName) {
        $query->orWhere('bankName', $bankName);
      }

    // Filter by accountNo
    if ($accountNo) {
        $query->orWhere('accountNo', $accountNo);
    }

      // Filter by status
      if ($status) {
        $query->where('status', $status);
      }

      $banklists = $query->latest()->get();

      // Check if any BankLists found
      if ($banklists->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
      }

      // Use the BankListResource to transform the data
      $transformedBankLists = BankListResource::collection($banklists);

      // Return paginated terminations transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => $transformedBankLists
      ], 200);
    }


    public function store(BankListRequest $request)
    {
        $bankData = BankList::where('employeeId',$request->employeeId)->first();
        if($bankData){
            return response()->json([
                'message' => 'Bank List already exists!',
            ], 200);
        }else{
            $lastBankList = BankList::orderBy('id', 'desc')->first();
            if ($lastBankList) {
                $nextId = $lastBankList->id + 1;
            } else {
                $nextId = 1;
            }
            $banklist = new BankList();
            $banklist->fill($request->all());
            $banklist->bankId = 'bank-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);
            $banklist->crBy = auth()->id();
            $banklist->status = 'active';

            $banklist->save();

            return response()->json([
                'message' => 'Bank List created successfully',
                'data' => new BankListResource($banklist),
            ], 200);
        }
      }
    public function show($id)
    {
        $banklist = BankList::find($id);
        if (!$banklist) {
          return response()->json(['message' => 'Bank List not found'], 404);
        }
        return new BankListResource($banklist);
      }

    public function update(BankListRequest $request, $id)
    {
        try {
            $banklist = BankList::find($id);
            if (!$banklist) {
                return $this->sendError('BankList not found.');
            }
            $banklist->fill($request->all());
            $banklist->crBy = auth()->id();


            $banklist->update();

            return response()->json([
                'message' => 'Bank List Updated successfully',
                'data' => new BankListResource($banklist),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request,$id){
        $banklist = BankList::find($id);
        $banklist->status = $request->status;

        $banklist->update();
        return response()->json([
            'message' => 'Bank List Status change successfully',
        ],200);
    }

    public function destroy($id)
    {
        $banklist = BankList::find($id);
        if (!$banklist) {
            return response()->json(['message' => 'Bank List not found'], 404);
        }
        $banklist->delete();
        return response()->json([
            'message' => 'Bank List deleted successfully',
        ],200);

     }

     public function importExcel(Request $request)
  {
     //dd($request->all());
    $this->validate($request, [
      'file' => 'required|file|mimes:csv',
    ]);
    $file = $request->file('file');
    try {
      Excel::import(new BankListImport, $request->file('file'));
      return response()->json([
        'message' => 'data insert successfully!'
      ], 200);
    } catch (ValidationException $e) {
      return response()->json([
        'message' => 'There Are Some Error Please Check'
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 403);
    }
  }

  public function exportExcel()
  {
    return Excel::download(new BankListExport, 'banklist.csv');
  }

  //getBankListPayrolls with all data

//   public function getBankListPayrolls(Request $request)
//   {
//       $sectorId = $request->input('sectorId');
//       $month = $request->input('month');
//       $paymentMethod = $request->input('paymentMethod');

//       $query = Payroll::with('bankList');

//       if ($sectorId) {
//           $query->where('sectorId', $sectorId);
//       }

//       if ($month) {
//           $query->where('month', $month);
//       }

//       if ($paymentMethod) {
//           $query->where('paymentMethod', $paymentMethod);
//       }

//       $data = $query->get()->map(function ($payroll) {
//           return [
//               'bankName' => $payroll->bankList->bankName ?? null,
//               'bankBranch' => $payroll->bankList->bankBranch ?? null,
//               'accountHolder' => $payroll->bankList->accountHolder ?? null,
//               'accountNo' => $payroll->bankList->accountNo ?? null,
//               'routingNo' => $payroll->bankList->routingNo ?? null,
//               'sectorId' => $payroll->sectorId,
//               'month' => $payroll->month,
//               'basics' => $payroll->basics,
//               'sGross' => $payroll->sGross,
//               'netReceivable' => $payroll->netReceivable,
//               'paymentMethod' => $payroll->paymentMethod,
//           ];
//       });

//       return response()->json($data);
//   }


  //getBankListPayrolls single sector filtering  data

// public function getBankListPayrolls(Request $request)
// {
//     $sectorId = $request->input('sectorId');
//     $month = $request->input('month');
//     $paymentMethod = $request->input('paymentMethod');

//     // Ensure at least one filter is present before querying the database
//     if (!$sectorId && !$month && !$paymentMethod) {
//         return response()->json([], 204); // Return empty response if no filters are applied
//     }

//     // Query payrolls with filters
//     $query = Payroll::with('bankList');

//     if ($sectorId) {
//         $query->where('sectorId', $sectorId);
//     }

//     if ($month) {
//         $query->where('month', $month);
//     }

//     if ($paymentMethod) {
//         $query->where('paymentMethod', $paymentMethod);
//     }

//     $data = $query->get()->map(function ($payroll) {
//         // Fetch sectorName if it's not directly related (assuming a Sector model relation exists)
//         $sectorName = optional($payroll->sector)->name ?? null;

//         return [
//             'bankName' => $payroll->bankList->bankName ?? null,
//             'bankBranch' => $payroll->bankList->bankBranch ?? null,
//             'accountHolder' => $payroll->bankList->accountHolder ?? null,
//             'accountNo' => $payroll->bankList->accountNo ?? null,
//             'routingNo' => $payroll->bankList->routingNo ?? null,
//             'sectorId' => $payroll->sectorId,
//             'sectorName' => $sectorName, // Added sectorName to the response
//             'month' => $payroll->month,
//             'basics' => $payroll->basics,
//             'sGross' => $payroll->sGross,
//             'netReceivable' => $payroll->netReceivable,
//             'paymentMethod' => $payroll->paymentMethod,
//         ];
//     });
//     return response()->json([
//         'message' => 'Success!',
//         'data' => $data
//       ], 200);
// }


// getBankListPayrolls single & multiple sector filtering data
public function getBankListPayrolls(Request $request)
{
    $sectorIds = $request->input('sectorId', []);
    $month = $request->input('month');
    $paymentMethod = $request->input('paymentMethod');


    if (empty($sectorIds) && !$month && !$paymentMethod) {
        return response()->json([], 204);
    }

    // Query payrolls with filters
    $query = Payroll::with('bankList');

    if (!empty($sectorIds)) {
        $query->whereIn('sectorId', $sectorIds);
    }

    if ($month) {
        $query->where('month', $month);
    }

    if ($paymentMethod) {
        $query->where('paymentMethod', $paymentMethod);
    }

    $data = $query->get()->map(function ($payroll) {

        $sectorName = optional($payroll->sector)->name ?? null;

        return [
            'bankName' => $payroll->bankList->bankName ?? null,
            'bankBranch' => $payroll->bankList->bankBranch ?? null,
            'accountHolder' => $payroll->bankList->accountHolder ?? null,
            'accountNo' => $payroll->bankList->accountNo ?? null,
            'routingNo' => $payroll->bankList->routingNo ?? null,
            'sectorId' => $payroll->sectorId,
            'sectorName' => $sectorName,
            'month' => $payroll->month,
            'basics' => $payroll->basics,
            'sGross' => $payroll->sGross,
            'netReceivable' => $payroll->netReceivable,
            'paymentMethod' => $payroll->paymentMethod,
        ];
    });

    return response()->json([
        'message' => 'Success!',
        'data' => $data
    ], 200);
}

}