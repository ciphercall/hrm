<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LeaveRequest extends FormRequest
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
//            'startDate' => 'date|max:255',
//            'endDate' => 'date|max:255',
//            'note' => 'required|string|max:255',
//            'reason' => 'required|string|max:500',
//            'status' => 'string|max:255',
        ];
    }
}
