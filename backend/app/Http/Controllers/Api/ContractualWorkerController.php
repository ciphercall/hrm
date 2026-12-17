<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ContractualWorker;
use App\Http\Requests\ContractualWorkerRequest;
use App\Http\Resources\ContractualWorkerResource;

class ContractualWorkerController extends Controller
{
  public function index(Request $request)
  {
    // Search by name and mobile
    $conWorkerId = $request->conWorkerId;
    $name = $request->name;
    $mobile = $request->mobile;
    $workerType = $request->workerType;

    $startDate = $request->startDate ?? null;
    $endDate = $request->endDate ?? null;
    $status = $request->status;

    $query = ContractualWorker::query();

    if($conWorkerId) {
        $query->where('conWorkerId', 'LIKE', '%' . $conWorkerId . '%');
      }

    if($name) {
      $query->where('name', 'LIKE', '%' . $name . '%');
    }

    if($mobile) {
      $query->where('mobile', $mobile);
    }

    if($workerType) {
      $query->where('workerType', $workerType);
    }

    if($status) {
      $query->where('status', $status);
    }

    if($startDate && $endDate) {
      $query->whereBetween('joinDate', [$startDate, $endDate]);
    }

    $conworkers = $query->latest()->get();

    if ($conworkers->isEmpty()) {
      return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    return ContractualWorkerResource::collection($conworkers);
  }


  public function store(ContractualWorkerRequest $request)
  {
    $lastConWorker = ContractualWorker::orderBy('id', 'desc')->first();

    if ($lastConWorker) {
      $nextId = $lastConWorker->id + 1;
    } else {
      $nextId = 1;
    }

    $conworker = new ContractualWorker();
    $conworker->fill($request->all());
    $conworker->conWorkerId = 'cwr-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);
    $conworker->crBy = auth()->id();
    $conworker->status = 'pending';
    $conworker->save();

    return response()->json([
      'message' => 'Contractual worker created successfully',
      'data' => new ContractualWorkerResource($conworker),
    ], 200);
  }

  public function show($id)
  {
    $conworker = ContractualWorker::find($id);

    if (!$conworker) {
      return response()->json([
        'message' => 'Contractual Workers not found'
      ], 404);
    }

    return new ContractualWorkerResource($conworker);
  }


  public function update(ContractualWorkerRequest $request, $id)
  {
    try {
      $conworker = ContractualWorker::find($id);
      if (!$conworker) {
        return $this->sendError('Contractual worker not found.');
      }

      $conworker->fill($request->all());
      $conworker->status = 'pending';
      $conworker->crBy = auth()->id();
      $conworker->update();

      return response()->json([
        'message' => 'Contractual Workers Updated successfully',
        'data' => new ContractualWorkerResource($conworker),
      ], 200);
    } catch (\Exception $e) {
      return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
    }
  }

  public function statusUpdate(Request $request, $id)
  {
    $conworker = ContractualWorker::find($id);
    $conworker->status = $request->status;
    $conworker->appBy = auth()->id();

    $conworker->update();
    return response()->json([
      'message' => 'Contractual Workers Status change successfully',
    ], 200);
  }

  public function destroy($id)
  {
    $conworker = ContractualWorker::find($id);
    if (!$conworker) {
      return response()->json(['message' => 'Contractual Workers not found'], 404);
    }
    $conworker->delete();
    return response()->json([
      'message' => 'Contractual Workers deleted successfully',
    ], 200);
  }

  public function getListForAttendance(Request $request) {
    try {
      $date = $request->date; 

      if (!$date) {
        return response()->json([
          'message' => 'Please send the date!',
        ], 400);
      }

      $name = $request->name; 
      $mobile = $request->mobile; 
      $workerType = $request->workerType; 

      $svc = new \App\Services\ContractWorker\AttendanceList(); 
      $data = $svc->getList($date, $name, $mobile, $workerType); 

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      dd($e); 
      return response()->json([
        'message' => 'Internal server error!',
      ], 200);
    }
  }

  public function getWorkerTrack(Request $request, $id) {
    try {
      $from = $request->dateFrom; 
      $to = $request->dateTo; 

      $svc = new \App\Services\ContractWorker\WorkerTrack(); 
      $data = $svc->getTrack($from, $to, $id); 

      return response()->json([
        'message' => 'Success!',
        'data' => $data
      ], 200);
    } catch (\Exception $e) {
      dd($e); 
      return response()->json([
        'message' => 'Internal server error!',
      ], 200);
    }
  }
}