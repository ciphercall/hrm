<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CandidateRequest extends FormRequest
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
            'firstName' => 'required|string|max:255',
            'lastName'  => 'required|string|max:255',
            // 'email'      => 'nullable|email',
            // 'phoneNumber' => 'required|min:11|max:14',
            'phoneNumber' => 'required|min:11|unique:candidates,phoneNumber',
            'fathersName' => 'required',
            'mothersName' => 'required',
            'familyNumber' => 'nullable',
            // 'image'      => 'nullable|image',
            'birthDate' => 'date|max:55',
            'gender' => 'string|max:255',
            'presentAddress' => 'nullable|string|max:255',
            'permanentAddress' => 'nullable|string|max:255',
            'bloodGroup' => 'nullable|string|max:55',
            'nid' => 'nullable|string|max:17',
            'maritalStatus' => 'string|max:55',
            'expectedSalary' => 'nullable|max:55',
            'education' => 'string|max:255',
            'experience' => 'string|max:255',
            //'cvFile' => 'file|mimes:pdf,doc,docx|max:2048',
            'cvFile' => 'nullable',
            'status' => 'nullable|string|max:55',
        ];

    }
}