<?php

namespace App\Exports;

use App\Models\UserActivity;
use Maatwebsite\Excel\Concerns\FromCollection;


class UserActivityExport implements FromCollection
{
    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        return UserActivity::select("id","user_id","module_name","message","module_details","created_at")->get();
    }
    public function headings(): array
    {
        return ["id","user_id","module_name","message","module_details","created_at"];
    }
}