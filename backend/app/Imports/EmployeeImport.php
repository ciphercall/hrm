<?php

namespace App\Imports;

use App\Models\Employee;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Illuminate\Validation\ValidationException;

class EmployeeImport implements ToModel , WithHeadingRow ,WithValidation
{
    /**
     * @param array $row
     *
     * @return \Illuminate\Database\Eloquent\Model|null
     */
    public function model(array $row)
    {
        $employee = Employee::create([
            'emp_id' => $row['emp_id'],
            'first_name' => $row['first_name'],
            'last_name' => $row['last_name'],
            'doj' => Carbon::createFromFormat('m/d/Y', $row['doj'])->format('Y-m-d'),
            'email' => $row['email'],
            'phone_number' => $row['phone_number'],
            'family_number' => $row['family_number'],
            'nid' => $row['nid'],
            'passport' => $row['passport'],
            'dob' => Carbon::createFromFormat('m/d/Y', $row['dob'])->format('Y-m-d'),
            'gender' => $row['gender'],
            'marital_status' => $row['marital_status'],
            'blood_group' => $row['blood_group'],
            'current_address' => $row['current_address'],
            'permanent_address' => $row['permanent_address'],
            'bank_details' => $row['bank_details'],
            'status' => $row['status'],
        ]);
        return $employee;
    }
    public function rules(): array
    {
        return [
//            'name' => 'required|max:55',
        ];
    }
    public function onError(ValidationException $e)
    {
        $errors = $e->errors();
        return redirect()->back()->withErrors($errors)->withInput();
    }
}
