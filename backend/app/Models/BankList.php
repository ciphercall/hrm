<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;


class BankList extends Model
{
    use HasFactory, SoftDeletes;
    protected $guarded = ['id'];

    public function employee()
    {
        return $this->hasOne(Employee::class, 'id', 'employeeId');
    }

    public function createdBy()
    {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    // Define the relationship to Payroll
    public function payroll()
    {
        return $this->hasOne(Payroll::class, 'employeeId', 'employeeId');
    }
}

