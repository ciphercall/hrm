<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BonusRequest extends FormRequest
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
            // 'employeeId' => 'required|exists:employees,id',
            // 'sector' => 'required|exists:sectors,id',
            'gross_salary' => 'nullable|numeric',
            'basic_salary' => 'nullable|numeric',
            'bonus_date' => 'nullable|date',
            'bonus_name' => 'nullable|string',
            'bonus_type' => 'nullable|string|in:flat,percentage',
            'bonus_category' => 'nullable|string',
            'amount' => 'nullable|numeric',
            'status' => 'nullable|string',
            'crby' => 'nullable|string',
            'appby' => 'nullable|string',
        ];
    }
}