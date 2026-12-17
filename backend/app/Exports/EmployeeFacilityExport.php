<?php

namespace App\Exports;

use App\Models\EmployeeFacility;
use Maatwebsite\Excel\Concerns\FromCollection;


class EmployeeFacilityExport implements FromCollection
{
    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        return EmployeeFacility::select("id","employeeId","employeeType","sectorId","companyId","designationId","departmentId","shiftId","fDate","jDate","mobileBill","probationPeriod","sGross","basics","houses","medicals","foods","pf","tLeave","mess","quarter","serviceBill","loanF","tax","paymentMethod","isFromFarm","eligibleLeaves","note","status","created_at")->get();
    }
    public function headings(): array
    {
        return ["id","employeeId","employeeType","sectorId","companyId","designationId","departmentId","shiftId","fDate","jDate","mobileBill","probationPeriod","sGross","basics","houses","medicals","foods","pf","tLeave","mess","quarter","serviceBill","loanF","tax","paymentMethod","isFromFarm","eligibleLeaves","note","status","created_at"];
    }
}