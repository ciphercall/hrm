<?php

namespace App\Imports;

use App\Models\BankList;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Illuminate\Validation\ValidationException;

class BankListImport implements ToModel , WithHeadingRow ,WithValidation
{
    /**
     * @param array $row
     *
     * @return \Illuminate\Database\Eloquent\Model|null
     */
    public function model(array $row)
    {
        $banklist = BankList::create([
            'bankId' => $row['bankId'],
            'employeeId' => $row['employeeId'],
            'bankName' => $row['bankName'],
            'bankBranch' => $row['bankBranch'],
            'accountHolder' => $row['accountHolder'],
            'accountNo' => $row['accountNo'],
            'routingNo' => $row['routingNo'],
            'note' => $row['note'],
            'status' => $row['status'],
        ]);
        return $banklist;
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