<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IncrementRequest extends FormRequest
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
            'currDeg' => 'required',
            'newDeg' => 'required',
            'incTitle' => 'required|string|max:255',
            'incDate' => 'date|max:55',
            'incNote' => 'nullable|string|max:500',
            'currSalary' => 'required',
            'serviceBill' => 'required',
            'jDate' => 'date|max:55',
            'incAmount' => 'required',
            'totalSalary' => 'required',
            'status' => 'nullable|string|max:55',
        ];
    }
}