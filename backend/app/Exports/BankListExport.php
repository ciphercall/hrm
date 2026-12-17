<?php

namespace App\Exports;

use App\Models\BankList;
use Maatwebsite\Excel\Concerns\FromCollection;


class BankListExport implements FromCollection
{
    /**
    * @return \Illuminate\Support\Collection
    */
    public function collection()
    {
        return BankList::select("id","bankId","employeeId","bankName","bankBranch","accountHolder","accountNo","routingNo","note","status","created_at")->get();
    }
    public function headings(): array
    {
        return ["id","bankId","employeeId","bankName","bankBranch","accountHolder","accountNo","routingNo","note","status","created_at"];
    }
}