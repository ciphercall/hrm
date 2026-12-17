<?php

namespace App\Exports;

use App\Models\Employee;
use Maatwebsite\Excel\Concerns\FromCollection;


class EmployeeExport implements FromCollection
{
    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        return Employee::select("id","emp_id","first_name","last_name","image","doj","email","phone_number","family_number","nid","passport","dob","gender","marital_status","blood_group","current_address","permanent_address","bank_details","status","created_at")->get();
    }
    public function headings(): array
    {
        return ["id","emp_id","first_name","last_name","image","doj","email","phone_number","family_number","nid","passport","dob","gender","marital_status","blood_group","current_address","permanent_address","bank_details","status","created_at"];
    }
}
