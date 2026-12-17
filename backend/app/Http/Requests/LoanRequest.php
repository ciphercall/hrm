<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LoanRequest extends FormRequest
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

            'loanAddDate' => 'date|max:55',
            'loanApproveDate' => 'nullable|date|max:55',
            'loanType' => 'required|string|max:55',
            'amount' => 'required',
            'interestPercentage' => 'required',
            'installmentType' => 'required|string|max:55',
            'installmentAmount' => 'required',
            'installmentCount' => 'required',
            'deadlineDate' => 'required',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',

        ];
    }
}