<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CandidateRequest;
use App\Http\Resources\CandidateResource;
use App\Models\Candidate;
use App\Traits\UploadAble;
use GuzzleHttp\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class CandidateController extends Controller
{
    use  UploadAble;
public function index000(Request $request)
{
    $candidateCode = $request->candidateCode ?? null;
    $circularId = $request->circularId ?? null;
    $fullName = $request->fullName ?? null;
    $phoneNumber = $request->phoneNumber ?? null;
    $status = $request->status ?? null;

    $query = Candidate::query();

    // Filter by candidateCode
    if ($candidateCode) {
        $query->where('candidateCode', 'LIKE', '%' . $candidateCode . '%');
    }

    // Filter by circularId
    if ($circularId) {
        $query->where('circularId', $circularId);
    }

    // Filter by fullName (combining firstName and lastName)
    if ($fullName) {
        $query->where(function ($query) use ($fullName) {
            $query->where('firstName', 'LIKE', '%' . $fullName . '%')
                  ->orWhere('lastName', 'LIKE', '%' . $fullName . '%');
        });
    }

    // Filter by phoneNumber
    if ($phoneNumber) {
        $query->where('phoneNumber', $phoneNumber);
    }

    // Filter by status
    if ($status) {
        $query->where('status', $status);
    }

    // Fetch candidates with eager loading of related data
    // $candidates = $query->latest()->paginate(10);
    $candidates = $query->latest()->get();

    // Check if any candidates found
    if ($candidates->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }

    // Use the CandidateResource to transform the data
    $transformedCandidates = CandidateResource::collection($candidates);

    // Return paginated candidates transformed with the resource
    return response()->json([
        'message' => 'Success!',
        'data' => $transformedCandidates
    ], 200);
}

public function index(Request $request)
{
    $candidateCode = $request->candidateCode ?? null;
    $circularId = $request->circularId ?? null;
    $fullName = $request->fullName ?? null;
    $phoneNumber = $request->phoneNumber ?? null;
    $status = $request->status ?? null;
    $limit = $request->input('limit', 100);

    $query = Candidate::query();

    // Filter by candidateCode
    if ($candidateCode) {
        $query->where('candidateCode', 'LIKE', '%' . $candidateCode . '%');
    }

    // Filter by circularId
    if ($circularId) {
        $query->where('circularId', $circularId);
    }

    // Filter by fullName (combining firstName and lastName)
    if ($fullName) {
        $query->where(function ($query) use ($fullName) {
            $query->where('firstName', 'LIKE', '%' . $fullName . '%')
                  ->orWhere('lastName', 'LIKE', '%' . $fullName . '%');
        });
    }

    // Filter by phoneNumber
    if ($phoneNumber) {
        $query->where('phoneNumber', $phoneNumber);
    }

    // Filter by status
    if ($status) {
        $query->where('status', $status);
    }

    // Fetch candidates with eager loading of related data
    // $candidates = $query->latest()->paginate(10);
    $candidates = $query->latest()
        ->paginate($limit);


    // Use the CandidateResource to transform the data
    // $transformedCandidates = CandidateResource::collection($candidates);

    // Return paginated candidates transformed with the resource
    return response()->json([
        'message' => 'Success!',
        'data' => CandidateResource::collection($candidates),
        'meta' => [
            'current_page' => $candidates->currentPage(),
            'last_page'    => $candidates->lastPage(),
            'per_page'     => $candidates->perPage(),
            'total'        => $candidates->total(),
        ]
    ], 200);
}

    public function store(CandidateRequest $request)
    {
        try {
            $lastCandidate = Candidate::orderBy('id', 'desc')->first();
            if ($lastCandidate) {
                $nextId = $lastCandidate->id + 1;
            } else {
                $nextId = 1;
            }
            $candidate = new Candidate();
            $candidate->candidateCode = 'can-' . str_pad($nextId, 3, '0', STR_PAD_LEFT);
            $candidate->circularId = $request->circularId;
            $candidate->firstName = $request->firstName;
            $candidate->lastName = $request->lastName;
            $candidate->email = $request->email;
            $candidate->phoneNumber = $request->phoneNumber;
            $candidate->fathersName = $request->fathersName;
            $candidate->mothersName = $request->mothersName;
            $candidate->familyNumber = $request->familyNumber;
            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 300, 300, config('imagepath.candidate'));
                $candidate->image = $filename;    //update new filename

            }
            $candidate->birthDate = $request->birthDate;
            $candidate->gender = $request->gender;
            $candidate->presentAddress = $request->presentAddress;
            $candidate->permanentAddress = $request->permanentAddress;
            $candidate->bloodGroup = $request->bloodGroup;
            $candidate->nid = $request->nid;
            $candidate->maritalStatus = $request->maritalStatus;
            $candidate->expectedSalary = $request->expectedSalary;
            $candidate->education = $request->education;
            $candidate->experience = $request->experience;
            //cvfile
            if ($request->hasFile('cvFile')) {
                $fileName = auth()->id() . '_' . time() . '.' . $request->cvFile->extension();
                $request->cvFile->move(public_path('file'), $fileName);
                $candidate->cvFile = $fileName;
            }
            $candidate->crBy = auth()->id();
            $candidate->status = 'pending';


            $candidate->save();
            // dd($employee);
            return response()->json([
                'message' => 'Candidate created successfully',
                'data' => new CandidateResource($candidate),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $candidate = Candidate::find($id);
        if (!$candidate) {
            return response()->json(['message' => 'Candidate not found'], 404);
        }
        return new CandidateResource($candidate);
    }


    public function update(CandidateRequest $request, $id)
    {
        try{

            $candidate = Candidate::find($id);

            if (!$candidate) {
                return $this->sendError('Candidate not found.');
            }

            if ($request->hasFile('image')){
                $filename = $this->uploadOne($request->image, 300, 300, config('imagepath.candidate'));
                $this->deleteOne(config('imagepath.candidate'), $candidate->image);
                $candidate->update(['image' => $filename]);
            }
            $candidate->circularId = $request->circularId;
            $candidate->firstName = $request->firstName;
            $candidate->lastName = $request->lastName;
            $candidate->email = $request->email;
            $candidate->phoneNumber = $request->phoneNumber;
            $candidate->fathersName = $request->fathersName;
            $candidate->mothersName = $request->mothersName;
            $candidate->familyNumber = $request->familyNumber;
            $candidate->birthDate = $request->birthDate;
            $candidate->gender = $request->gender;
            $candidate->presentAddress = $request->presentAddress;
            $candidate->permanentAddress = $request->permanentAddress;
            $candidate->bloodGroup = $request->bloodGroup;
            $candidate->nid = $request->nid;
            $candidate->maritalStatus = $request->maritalStatus;
            $candidate->expectedSalary = $request->expectedSalary;
            $candidate->education = $request->education;
            $candidate->experience = $request->experience;
            //cvfile
            if ($request->hasFile('cvFile')) {
                $fileName = auth()->id() . '_' . time() . '.' . $request->cvFile->extension();
                $request->cvFile->move(public_path('file'), $fileName);
                $candidate->cvFile = $fileName;
            }
            $candidate->status = $request->status;
            $candidate->update();

            return response()->json([
                'message' => 'Candidate Updated successfully',
                'data' => new CandidateResource($candidate),
            ],200);
        }
        catch(\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    // public function statusUpdate(Request $request,$id){
    //     $candidate = Candidate::find($id);
    //     $candidate->status = $request->status;
    //     $candidate->update();
    //     return response()->json([
    //         'message' => 'Candidate Status change successfully',
    //     ],200);
    // }



public function statusUpdate(Request $request, $id)
{
    $candidate = Candidate::find($id);
    if (!$candidate) {
        return response()->json(['message' => 'Candidate not found'], 404);
    }

    // Update candidate status
    $candidate->status = $request->status;
    $candidate->update();

    // Send confirmation SMS
    $message = "Dear " . $candidate->firstName . ", You are selected for HRM Interview. Status: " . $request->status; // Customize the message as needed
    $phoneNumber = $candidate->phoneNumber;
    $apiUrl = 'https://msg.elitbuzz-bd.com/smsapi';
    $apiKey = 'C200894565e05e851e7cc1.67587088';
    $senderId = '8809601011497';
    $queryParams = http_build_query([
        'api_key' => $apiKey,
        'type' => 'text',
        'contacts' => $phoneNumber,
        'senderid' => $senderId,
        'msg' => $message
    ]);
    $client = new Client();
    $response = $client->get("$apiUrl?$queryParams");
    $statusCode = $response->getStatusCode();




//    $SmsCredential = view()->shared('sms');
//    $response = Http::post($SmsCredential->url, [
//        'api_key' => $SmsCredential->apiKey,
//        'senderId' => $SmsCredential->senderId,
//        'type' => $SmsCredential->type,
//        'msg' => $message,
//        'contacts' => $phoneNumber
//    ]);

    if ($statusCode == 200) {
        return response()->json(['message' => 'Candidate status updated successfully and SMS sent']);
    }

    // The status change already committed; a failed SMS is a warning, not a
    // failure of the request. Returning 500 made operators retry a change that
    // had already been applied.
    return \App\Support\ApiError::partial(
        [['code' => 'SMS_SEND_FAILED', 'message' => 'The candidate status was saved, but the SMS could not be sent.']],
        'Candidate status updated, but the SMS was not sent.'
    );
}

    public function destroy($id)
    {
        $candidate = Candidate::find($id);
        if (!$candidate) {
            return response()->json(['message' => 'Candidate not found'], 404);
        }
        if ($candidate->image) {
            $this->deleteOne(config('imagepath.candidate'), $candidate->image);
        }

        if ($candidate->cvFile) {
            $this->deleteOne(public_path('file'), $candidate->cvFile);
        }

        $candidate->delete();
        return response()->json([
            'message' => 'Candidate deleted successfully',
        ],200);
    }

    public function selectedCandidate()
{
    $selectedCandidates = Candidate::where('status', 'selected')->latest()->paginate(10);

    if ($selectedCandidates->isEmpty()) {
        return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
    }
    $transformedCandidates = CandidateResource::collection($selectedCandidates);

    return response()->json([
        'message' => 'Selected candidates successfully',
        'data' => $transformedCandidates
    ], 200);
}

public function getCandidateList()
{
  $selectedCandidateList = Candidate::with(['circular'])
    ->where('status', 'selected')
    ->select('id', 'candidateCode','firstName','lastName', 'circularId')
    ->get();

  $selectedCandidateList = $selectedCandidateList->map(function ($cList) {
    return [
      'id' => $cList->id,
      'candidateCode' => $cList->candidateCode,
      'firstName' => $cList->firstName,
      'lastName' => $cList->lastName,
      'circular' => [
        'id' => $cList->circular->id ?? null,
        'cId' => $cList->circular->cId ?? null,
        'cName' => $cList->circular->cName ?? null,
      ],
    ];
  });

  return response()->json([
    'data' => $selectedCandidateList
  ], 200);
}


}