<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class HolidayRequest extends FormRequest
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
            'holidayName' => 'required|string|max:255',
            'holidayType' => 'nullable',
            'depHoliday' => 'required',
            'startDate' => 'date|max:55',
            'endDate' => 'date|max:55',
            'description' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
        ];
    }
}