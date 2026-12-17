<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PayrollRequest extends FormRequest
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
            'employeeId' => 'required',
            'sectorId' => 'required',
            'basic' => 'nullable',
            'house' => 'nullable',
            'medical' => 'nullable',
            'food' => 'nullable',
            'mess' => 'nullable',
            'quarter' => 'nullable',
            'date' => 'date|max:55',
            'absDays'=>'nullable',
            'absTk' => 'nullable',
            'providentFund' => 'required',
            'advSalary' => 'nullable',
            'punish' => 'nullable',
            'serviceBill' => 'nullable',
            'tax' => 'nullable',
            'loanAdjPf' => 'nullable',
            'loanAdjPer' => 'nullable',
            'paymentMethod' => 'nullable',
            'othersPaymentPay' => 'nullable',
            'othersPaymentRec' => 'nullable',
            'transportAllowance' => 'nullable',
            'advanceSalary' => 'nullable',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
          ];
    }
}
