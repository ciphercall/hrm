<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Requests\KPIQuestionRequest;
use App\Http\Requests\KPIQuestionsRequest;
use App\Http\Resources\KPIQuestionResource;
use App\Models\KPIQuestion;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\Request;

class KPIQuestionController extends Controller
{
    public function index000()
    {
        $questions = KPIQuestion::latest()->get();
        if ($questions->isEmpty()) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return response()->json([
          'message' => 'Success!',
          'data'=> KPIQuestionResource::collection($questions)
        ]);
    }

    public function index(Request $request)
{
    $department = $request->department ?? null;
    $question = $request->question ?? null;
    $kpiOrPerformanceQue = $request->kpiOrPerformanceQue ?? null;
    $questionFor = $request->questionFor ?? null;

    $query = KPIQuestion::with('departmentId');

    if ($department) {
        $query->where('department', $department);
    }

    // if ($question) {
    //     $query->where('question', 'LIKE', '%' . $question . '%');
    // }

    if ($question)    $query->where('id', $question);

    if ($kpiOrPerformanceQue) {
        $query->where('kpiOrPerformanceQue', $kpiOrPerformanceQue);
    }

    if ($questionFor) {
        switch ($questionFor) {
            case 'forWorker':
                $query->where('forWorker', 1);
                break;

            case 'forOfficer':
                $query->where('forOfficer', 1);
                break;

            case 'forSupervisor':
                $query->where('forSupervisor', 1);
                break;

            case 'performanceForWorker':
                $query->where('performanceForWorker', 1);
                break;

            case 'performanceForOfficer':
                $query->where('performanceForOfficer', 1);
                break;

            case 'performanceForSupervisor':
                $query->where('performanceForSupervisor', 1);
                break;
        }
    }

    $questions = $query->latest()->get();

    if ($questions->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    return response()->json([
        'message' => 'Success!',
        'data' => KPIQuestionResource::collection($questions)
    ], 200);
}

    public function store(KPIQuestionRequest $request)
    {
      try {
        $question = new KPIQuestion();
        $question->question = $request->question;
        $question->forWorker = $request->forWorker;
        $question->forOfficer = $request->forOfficer;
        $question->forSupervisor = $request->forSupervisor;
        $question->performanceForWorker = $request->performanceForWorker;
        $question->performanceForOfficer = $request->performanceForOfficer;
        $question->performanceForSupervisor = $request->performanceForSupervisor;
        $question->department = $request->department;
        $question->perQueMark = $request->perQueMark;
        $question->kpiOrPerformanceQue = $request->kpiOrPerformanceQue;

        $question->save();
        return response()->json([
          'message' => 'Success!',
          'data' => new KPIQuestionResource($question)
        ], 201);
      } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
      }
    }

    public function show($id)
    {
      $kpiQuestion = KPIQuestion::find($id);

      if (!$kpiQuestion) {
          return response()->json(['message' => 'No data found', 'data' => [] ], 404);
      }

      return response()->json([
          'message' => 'Success!',
          'data' => new KPIQuestionResource($kpiQuestion)
      ], 200);
    }


    public function update(KPIQuestionRequest $request, $id)
    {
      $kpiQuestion = KPIQuestion::find($id);
        if (!$kpiQuestion) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
      $kpiQuestion->question = $request->question;
      $kpiQuestion->forWorker = $request->forWorker;
      $kpiQuestion->forOfficer = $request->forOfficer;
      $kpiQuestion->forSupervisor = $request->forSupervisor;
      $kpiQuestion->performanceForWorker = $request->performanceForWorker;
      $kpiQuestion->performanceForOfficer = $request->performanceForOfficer;
      $kpiQuestion->performanceForSupervisor = $request->performanceForSupervisor;
      $kpiQuestion->department = $request->department;
      $kpiQuestion->perQueMark = $request->perQueMark;
      $kpiQuestion->kpiOrPerformanceQue = $request->kpiOrPerformanceQue;

      $kpiQuestion->update();
      return response()->json([
        'message' => 'Success!',
        'data' => new KPIQuestionResource($kpiQuestion)
      ],200);
    }

    public function destroy($id)
    {
       $kpiQuestion = KPIQuestion::find($id);
        if (!$kpiQuestion) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        $kpiQuestion->delete();
      return response()->json(['message' => 'KPI Question deleted successfully']);
    }

    public function getDeletedData()
    {
        $kpiQuestion = KPIQuestion::onlyTrashed()->get();
        if ($kpiQuestion->isEmpty()) {
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return response()->json([
            'message' => 'Get Deleted Data Successfully!',
            'data' => KPIQuestionResource::collection($kpiQuestion)
        ],200);
    }

    public function makeRestoreData($id)
    {
        try {
            $kpiQuestion = KPIQuestion::withTrashed()->find($id);
            if (!$kpiQuestion) {
                return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
            }
            $kpiQuestion->restore();
            return response()->json([
                'message' => 'Restore Deleted Data Successfully!',
                'data' =>new KPIQuestionResource($kpiQuestion)
            ],200);
        } catch (DecryptException $e) {
            abort(404);
        }
    }

    public function dataDeletePermanently($id)
    {
        try {
            $kpiQuestion = KPIQuestion::withTrashed()->find($id);
            if (!$kpiQuestion) {
                return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
            }
            $kpiQuestion->forceDelete();
            return response()->json([
                'message' => 'Delete Data Permanently!!',
            ],200);
        } catch (DecryptException $e) {
            abort(404);
        }
    }




}
