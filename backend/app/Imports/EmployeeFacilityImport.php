<?php

namespace App\Imports;

use App\Models\EmployeeFacility;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Illuminate\Validation\ValidationException;

class EmployeeFacilityImport implements ToModel , WithHeadingRow ,WithValidation
{
    /**
     * @param array $row
     *
     * @return \Illuminate\Database\Eloquent\Model|null
     */
    public function model(array $row)
    {
        $employeefacility = EmployeeFacility::create([
            'employeeId' => $row['employeeId'],
            'employeeType' => $row['employeeType'],
            'sectorId' => $row['sectorId'],
            'companyId' => $row['companyId'],
            'designationId' => $row['designationId'],
            'departmentId' => $row['departmentId'],
            'shiftId' => $row['shiftId'],
            'fDate' => Carbon::createFromFormat('m/d/Y', $row['fDate'])->format('Y-m-d'),
            'jDate' => Carbon::createFromFormat('m/d/Y', $row['jDate'])->format('Y-m-d'),
            'mobileBill' => $row['mobileBill'],
            'probationPeriod' => $row['probationPeriod'],
            'sGross' => $row['sGross'],
            'basics' => $row['basics'],
            'houses' => $row['houses'],
            'medicals' => $row['medicals'],
            'foods' => $row['foods'],
            'pf' => $row['pf'],
            'tLeave' => $row['tLeave'],
            'mess' => $row['mess'],
            'quarter' => $row['quarter'],
            'serviceBill' => $row['serviceBill'],
            'loanF' => $row['loanF'],
            'tax' => $row['tax'],
            'paymentMethod' => $row['paymentMethod'],
            'isFromFarm' => $row['isFromFarm'],
            'eligibleLeaves' => $row['eligibleLeaves'],
            'note' => $row['note'],
            'status' => $row['status'],
        ]);
        return $employeefacility;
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