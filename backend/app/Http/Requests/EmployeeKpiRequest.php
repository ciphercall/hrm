<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class EmployeeKpiRequest extends FormRequest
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
            'kpiPerson' => 'required|string|max:255',
            'selectMonth' => 'date|max:55',
            // 'workExperienceOfficer' => 'required',
            //'workExperienceWorker' => 'required',
            'totalEmpXp' => 'required',
            'totalWorkerXp' => 'required',
            'note' => 'required|string|max:500',
            'status' => 'nullable|string|max:55',
          ];
    }
}
