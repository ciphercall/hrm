<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HrSettingRequest;
use App\Http\Resources\HrSettingResource;
use App\Models\HrSetting;
use App\Models\UserActivity;
use Illuminate\Http\Request;

class HrSettingController extends Controller
{
    public function index()
    {
        $hrsettings = HrSetting::latest()->paginate(10);

        if($hrsettings->isEmpty()){
            return response()->json(['success' => true, 'data' => [], 'meta' => ['total' => 0]], 200);
        }
        return HrSettingResource::collection($hrsettings);
     }

    public function store(HrSettingRequest $request)
    {
        try {
            $lastHrSetting = HrSetting::orderBy('id', 'desc')->first();
            if ($lastHrSetting) {
                $nextId = $lastHrSetting->id + 1;
            } else {
                $nextId = 1;
            }
            $hrsetting = new HrSetting();
            $hrsetting->loanInt = $request->loanInt;
            $hrsetting->pfInterest = $request->pfInterest;
            $hrsetting->totalHoliday = $request->totalHoliday;
            $hrsetting->workerOverTimeRate = $request->workerOverTimeRate;
            $hrsetting->officerOverTimeRate = $request->officerOverTimeRate;
            $hrsetting->guestMealRate = $request->guestMealRate;
            $hrsetting->workerMealRate = $request->workerMealRate;
            $hrsetting->hOfficeEmpMealRate = $request->hOfficeEmpMealRate;
            $hrsetting->pfProfit = $request->pfProfit;
            $hrsetting->goDate = $request->goDate;
            $hrsetting->messDepositAmount = $request->messDepositAmount;
            $hrsetting->probationPeriod = $request->probationPeriod;
            $hrsetting->others = $request->others;
            $hrsetting->crBy = auth()->id();
            $hrsetting->note = $request->note;
            $hrsetting->status = 'pending';
            $hrsetting->save();
            $userActivity = UserActivity::create([
                'user_id' => auth()->user()->id,
                'module_name' => 'HrSetting',
                'message' => 'New HrSetting created successfully',
                'module_details' => json_encode([
                    'loanInt' => $hrsetting->loanInt,
                    'pfInterest' => $hrsetting->pfInterest,
                    'totalHoliday' => $hrsetting->totalHoliday,
                    'pfProfit' => $hrsetting->pfProfit,
                    'goDate' => $hrsetting->goDate,
                    'messDepositAmount' => $hrsetting->messDepositAmount,
                    'probationPeriod' => $hrsetting->probationPeriod,
                    'note' => $hrsetting->note,
                ]),
             ]);
            return response()->json([
                'message' => 'HrSetting created successfully',
                'data' => new HrSettingResource($hrsetting),
            ],200);
        } catch(\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }    }


    public function show($id)
    {
        $hrsetting = HrSetting::find($id);
        if (!$hrsetting) {
            return response()->json(['message' => 'HrSetting not found'], 404);
        }
        return new HrSettingResource($hrsetting);
    }

    public function update(HrSettingRequest $request, $id)
    {
        try{

            $hrsetting = HrSetting::find($id);

            if (!$hrsetting) {
                return $this->sendError('HrSetting not found.');
            }

            $hrsetting->loanInt = $request->loanInt;
            $hrsetting->pfInterest = $request->pfInterest;
            $hrsetting->totalHoliday = $request->totalHoliday;
            $hrsetting->workerOverTimeRate = $request->workerOverTimeRate;
            $hrsetting->officerOverTimeRate = $request->officerOverTimeRate;
            $hrsetting->guestMealRate = $request->guestMealRate;
            $hrsetting->workerMealRate = $request->workerMealRate;
            $hrsetting->hOfficeEmpMealRate = $request->hOfficeEmpMealRate;
            $hrsetting->pfProfit = $request->pfProfit;
            $hrsetting->goDate = $request->goDate;
            $hrsetting->messDepositAmount = $request->messDepositAmount;
            $hrsetting->probationPeriod = $request->probationPeriod;
            $hrsetting->others = $request->others;
            $hrsetting->note = $request->note;
            $hrsetting->status = $request->status;
            $hrsetting->update();

            $userActivity = UserActivity::create([
                'user_id' => auth()->user()->id,
                'module_name' => 'HrSetting',
                'message' =>'HrSetting Updated Successfully!',

            ]);
            return response()->json([
                'message' => 'HrSetting Updated successfully',
                'data' => new HrSettingResource($hrsetting),
            ],200);
        }
        catch(\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request,$id){
        $hrsetting = HrSetting::find($id);
        $hrsetting->status = $request->status;
        $hrsetting->update();
        return response()->json([
            'message' => 'HrSetting Status change successfully',
        ],200);
    }

    public function destroy($id)
    {
        $hrsetting = HrSetting::find($id);
        if (!$hrsetting) {
            return response()->json(['message' => 'HrSetting not found'], 404);
        }
        $userActivity = UserActivity::create([
            'user_id' => auth()->user()->id,
            'module_name' => 'HrSetting',
            'message' =>'HrSetting Deleted Successfully!',
        ]);
        $hrsetting->delete();
        return response()->json([
            'message' => 'HrSetting deleted successfully',
        ],200);

    }
}
