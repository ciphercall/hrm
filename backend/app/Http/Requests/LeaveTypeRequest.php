<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LeaveTypeRequest extends FormRequest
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
            'lName' => 'required|string|max:255',
            'days' => 'required|string|max:255',
            'isPaid' => 'nullable',
            'description' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
        ];
    }
}