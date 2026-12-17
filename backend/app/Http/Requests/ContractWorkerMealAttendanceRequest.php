<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ContractWorkerMealAttendanceRequest extends FormRequest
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
            'totalMeals' => 'nullable',
            'totalPresent' => 'nullable',
            'cwDate' => 'date|max:55',
            'paymentStatus' => 'nullable',
            'status' => 'nullable|string|max:55',
        ];
    }
}