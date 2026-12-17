<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\InterviewRequest;
use App\Http\Resources\InterviewResource;
use App\Models\Interview;
use App\Models\UserActivity;
use Illuminate\Http\Request;

class InterviewController extends Controller
{
    public function index(Request $request)
    {
      $oneMonthAgo = now()->subYear()->format('Y-m-d');
      $today = today()->format('Y-m-d');

      $interviewId = $request->interviewId ?? null;
      $candidateCode = $request->candidateCode ?? null;
    //   $jobPosition = $request->jobPosition ?? null;
      $designationId = $request->designationId ?? null;

      $startDate = $request->input('startDate', $oneMonthAgo);
      $endDate = $request->input('endDate', $today);

      $startDate = $startDate ?? $oneMonthAgo;
      $endDate = $endDate ?? $today;

      $status = $request->status ?? null;
      $limit = $request->input('limit', 100);

      $query = Interview::query();

      // Filter by interviewId
      if ($interviewId) {
      $query->Where('interviewId', 'LIKE', '%' . $interviewId . '%');

      }
      // Filter by candidateCode
      if ($candidateCode) {
      $query->orWhere('candidateCode', $candidateCode);
      }
      // Filter by jobPosition
      if ($designationId) {
       $query->orWhere('designationId', $designationId);
      }

      // Filter by interviewDate range
      if ($startDate || $endDate) {
          $query->whereBetween('interviewDate', [$startDate, $endDate]);
      }

      // Filter by status
      if ($status) {
          $query->where('status', $status);
      }


    //$interviews = $query->latest()->get();
    $interviews = $query->latest()
    ->paginate($limit);

      // Return paginated interviews transformed with the resource
      return response()->json([
        'message' => 'Success!',
        'data' => InterviewResource::collection($interviews),
        'meta' => [
            'current_page' => $interviews->currentPage(),
            'last_page'    => $interviews->lastPage(),
            'per_page'     => $interviews->perPage(),
            'total'        => $interviews->total(),
        ]
      ], 200);
   }

    public function store(InterviewRequest $request)
    {
        try {
            $lastInterview = Interview::orderBy('id', 'desc')->first();
            if ($lastInterview) {
                $nextId = $lastInterview->id + 1;
            } else {
                $nextId = 1;
            }
            $interview = new Interview();
            $interview->interviewId = 'int-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);
            $interview->companyId = $request->companyId;
            $interview->sectorId = $request->sectorId;
            $interview->designationId = $request->designationId;
            $interview->candidateCode = $request->candidateCode;
            $interview->jobPosition = $request->jobPosition;
            $interview->interviewDate = $request->interviewDate;
            $interview->computerKnowledge = $request->computerKnowledge;
            $interview->workExperience = $request->workExperience;
            $interview->leadership = $request->leadership;
            $interview->maturity = $request->maturity;
            $interview->attitudeEnergy = $request->attitudeEnergy;
            $interview->expectedSalary = $request->expectedSalary;
            $interview->selectedSalary = $request->selectedSalary;
            $interview->facility = $request->facility;
            $interview->interviewer = $request->interviewer;
            $interview->vivaMarks = $request->vivaMarks;
            $interview->writtenMarks = $request->writtenMarks;
            $interview->mcqMarks = $request->mcqMarks;
            $interview->totalMarks = $request->totalMarks;
            $interview->recommendation = $request->recommendation;
            $interview->selection = $request->selection;
            $interview->crBy = auth()->id();
            $interview->note = $request->note;
            $interview->status = 'pending';
            $interview->save();
            // dd($employee);
            return response()->json([
                'message' => 'Interview created successfully',
                'data' => new InterviewResource($interview),
            ],200);
        } catch(\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $interview = Interview::find($id);
        if (!$interview) {
            return response()->json(['message' => 'Interview not found'], 404);
        }
        return new InterviewResource($interview);
    }


    public function update(InterviewRequest $request, $id)
    {
        try{

            $interview = Interview::find($id);

            if (!$interview) {
                return $this->sendError('Interview not found.');
            }
            $interview->companyId = $request->companyId;
            $interview->sectorId = $request->sectorId;
            $interview->designationId = $request->designationId;
            $interview->candidateCode = $request->candidateCode;
            $interview->jobPosition = $request->jobPosition;
            $interview->interviewDate = $request->interviewDate;
            $interview->computerKnowledge = $request->computerKnowledge;
            $interview->workExperience = $request->workExperience;
            $interview->leadership = $request->leadership;
            $interview->maturity = $request->maturity;
            $interview->attitudeEnergy = $request->attitudeEnergy;
            $interview->expectedSalary = $request->expectedSalary;
            $interview->selectedSalary = $request->selectedSalary;
            $interview->facility = $request->facility;
            $interview->interviewer = $request->interviewer;
            $interview->vivaMarks = $request->vivaMarks;
            $interview->writtenMarks = $request->writtenMarks;
            $interview->mcqMarks = $request->mcqMarks;
            $interview->totalMarks = $request->totalMarks;
            $interview->recommendation = $request->recommendation;
            $interview->selection = $request->selection;
            $interview->note = $request->note;
            $interview->status = $request->status;

            $interview->update();

            return response()->json([
                'message' => 'Interview Updated successfully',
                'data' => new InterviewResource($interview),
            ],200);
        }
        catch(\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request,$id){
        $interview = Interview::find($id);
        $interview->status = $request->status;
        $interview->appBy = auth()->id();

        $interview->update();
        return response()->json([
            'message' => 'Interview Status change successfully',
        ],200);
    }
    public function destroy($id)
    {
        $interview = Interview::find($id);
        if (!$interview) {
            return response()->json(['message' => 'Interview not found'], 404);
        }
        $interview->delete();
        return response()->json([
            'message' => 'Interview deleted successfully',
        ],200);

     }
}