<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TerminationRequest extends FormRequest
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
            'terminationType' => 'required',
            'noticeDate' => 'date|max:55',
            'terminationDate' => 'date|max:55',
            'pfStatus' => 'nullable',
            'salaryStatus' => 'nullable',
            'attendanceStatus' => 'nullable',
            'messStatus' => 'nullable',
            'serviceStatus' => 'nullable',
            'attachment' => 'nullable',
            'others' => 'nullable',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
     ];
    }
}