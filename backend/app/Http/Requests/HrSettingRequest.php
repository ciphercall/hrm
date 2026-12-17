<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class HrSettingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'loanInt' => 'required',
            'pfInterest' => 'required',
            'totalHoliday' => 'required',
            'workerOverTimeRate' => 'required',
            'officerOverTimeRate' => 'required',
            'guestMealRate' => 'required',
            'workerMealRate' => 'required',
            'hOfficeEmpMealRate' => 'required',
            'pfProfit' => 'required',
            'goDate' => 'date|max:55',
            'messDepositAmount' => 'required',
            'probationPeriod' => 'required',
            'others' => 'nullable',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
     ];
    }
}
