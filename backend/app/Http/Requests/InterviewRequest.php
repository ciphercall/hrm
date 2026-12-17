<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class InterviewRequest extends FormRequest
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
            //'candidateCode' => 'required|string|max:55',
            'jobPosition' => 'nullable',
            'interviewDate' => 'date|max:55',
            'computerKnowledge' => 'required|string|max:255',
            'workExperience' => 'required|string|max:255',
            'leadership' => 'nullable|string|max:255',
            'maturity' => 'required|string|max:255',
            'attitudeEnergy' => 'required|string|max:255',
            'expectedSalary' => 'required|string|max:55',
            'selectedSalary' => 'required|string|max:55',
            'facility' => 'nullable|string|max:255',
            'interviewer' => 'required|string|max:255',
            'vivaMarks' => 'required|string|max:55',
            'writtenMarks' =>'nullable|string|max:55',
            'mcqMarks' => 'nullable|string|max:55',
            'totalMarks' => 'required|string|max:55',
            'recommendation' => 'nullable|string|max:255',
            'selection' => 'required|string|max:255',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
        ];
    }
}
