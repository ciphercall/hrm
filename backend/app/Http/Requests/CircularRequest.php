<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CircularRequest extends FormRequest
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
            'cName' => 'required|string|max:255',
            'campaignType' => 'required|string|max:255',
            'education' => 'required|string|max:255',
            'qualification' => 'required|string|max:255',
            'age' => 'required|string|max:55',
            'jobType' => 'required|string|max:255',
            'experience' => 'required|string|max:255',
            'salaryRange' => 'required|string|max:55',
            'vacancy' => 'required|string|max:55',
            'postDate' => 'date|max:55',
            'lastDate' => 'date|max:55',
            'circularAssignBy' => 'required|string|max:55',
            'description' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',


        ];
    }
}