<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Payroll extends Model
{
    use HasFactory, SoftDeletes;
    protected $guarded = ['id'];

    public function employee()
    {
        return $this->hasOne(Employee::class, 'id', 'employeeId');
    }

    public function sector()
    {
        return $this->hasOne(Sector::class, 'id', 'sectorId');
    }

    public function createdBy()
    {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy()
    {
        return $this->hasOne(User::class, 'id', 'appBy');
    }

    // Define the relationship to BankList
    public function bankList()
    {
        return $this->belongsTo(BankList::class, 'employeeId', 'employeeId');
    }
}

