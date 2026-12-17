<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ContractWorkerAttendanceMealDetailsRequest extends FormRequest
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
            'breakfast' => 'nullable',
            'lunch' => 'nullable',
            'dinner' => 'nullable',
            'WorkerType' => 'nullable',
            'WorkAttendance' => 'nullable',
            'cwDate' => 'date|max:55',

        ];
    }
}