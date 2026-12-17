<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
class EmployeeFacilityRequest extends FormRequest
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
        $employeeIdRule = [
            'required',
            Rule::unique('employee_facilities')->ignore($this->route('employee_facility')),
        ];
        return [
            'employeeId' => $employeeIdRule,
            'companyId' => 'required',
            'sectorId' => 'required',
            'designationId' => 'required',
            'departmentId' => 'required',
            'shiftId' => 'required',
            'employeeType' => 'required|string|max:255',
            'fDate' => 'date|max:55',
            'jDate' => 'date|max:55',
            'mobileBill' => 'nullable',
            'probationPeriod'=>'nullable',
            'sGross' => 'required',
            'basics' => 'required',
            'houses' => 'nullable',
            'medicals' => 'nullable',
            'foods' => 'nullable',
            'pf' => 'nullable',
            'tLeave' => 'required',
            'mess' => 'nullable',
            'quarter' => 'nullable',
            'serviceBill' => 'nullable',
            'zoneId' => 'nullable|integer|min:1',
            'loanF' => 'nullable',
            'tax' => 'nullable',
            'tadaBill' => 'nullable',
            'others' => 'nullable',
            'othersPayable' => 'nullable',
            'paymentMethod' => 'nullable',
            'note' => 'nullable|string|max:500',
            'status' => 'nullable|string|max:55',
            'isFromFarm' => 'nullable',
            'isSalesPerson' => 'nullable|boolean',
            'eligibleLeaves' => 'nullable',
            'appUserEnabled' => 'nullable|boolean',
            'appUserEmail' => 'nullable|email|max:255',
            'appUserPassword' => 'nullable|string|min:8|max:50',
            'appUserMobileAccess' => 'nullable|boolean',
            'appUserResetPassword' => 'nullable|boolean',
          ];

    }
    public function messages()
    {
        return [
            'employeeId.unique' => 'Employee facility already exited!',
        ];
    }
}
