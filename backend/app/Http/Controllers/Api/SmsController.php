<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\SmsRequest;
use App\Http\Resources\SmsResource;
use App\Models\Sms;
use Illuminate\Http\Request;

class SmsController extends Controller
{

    public function index()
    {
        $sms = Sms::latest()->get();
        $smslast = SmsResource::collection($sms);

       return response()->json([
           'message' => 'Successful',
           'data' => $smslast
       ],200);

    }
    public function store(SmsRequest $request)
    {
        $sms = Sms::create($this->credentialPayload($request));

        return response()->json([
            'message' => 'SMS Credential Created Successfully!',
            'data' => new SmsResource($sms),
        ], 201);
    }

    public function show($id)
    {
        $sms = Sms::find($id);
        if (!$sms) {
            return response()->json(['message' => 'Sms not found'], 404);
        }

        return response()->json([
            'message' => 'Successful',
            'data' => new SmsResource($sms),
        ], 200);
    }

    public function update(SmsRequest $request, $id)
    {
        $sms = Sms::find($id);
        if (!$sms) {
            return response()->json(['message' => 'Sms not found'], 404);
        }
        $sms->update($this->credentialPayload($request));
        return response()->json([
            'message' => 'SMS Credential Updated Successfully!',
            'data' => new SmsResource($sms),
        ],200);

    }

    public function destroy($id)
    {
        $sms = Sms::find($id);
        if (!$sms) {
            return response()->json(['message' => 'Sms not found'], 404);
        }
        $sms->delete();

        return response()->json([
            'message' => 'SMS Credential Deleted Successfully!',
        ], 200);
    }

    private function credentialPayload(SmsRequest $request): array
    {
        return [
            'apiKey' => $request->apiKey,
            'senderId' => $request->senderId,
            'language' => $request->language,
            'type' => $request->type,
            'url' => $request->url,
            'headerTxtEn' => $request->headerTxtEn,
            'headerTxtBn' => $request->headerTxtBn,
            'footerTxtEn' => $request->footerTxtEn,
            'footerTxtBn' => $request->footerTxtBn,
        ];
    }
}
