<?php

namespace App\Models;


use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Employee extends Model
{
    use HasFactory, SoftDeletes;
    protected $guarded = ['id'];

    public function leave()
    {
        return $this->hasMany(Leave::class, 'employeeId');
    }

    public function facility()
    {
        return $this->hasOne(EmployeeFacility::class, 'employeeId', 'id');
    }
    public function candidate()
    {
        return $this->hasOne(Candidate::class, 'id', 'candidateCode');
    }


    public function bonuses()
    {
        return $this->hasMany(Bonus::class, 'employeeId');
    }


    //
    public function facilities()
    {
        return $this->hasMany(EmployeeFacility::class, 'employeeId');
    }

    // public function attendances()
    // {
    //     return $this->hasMany(Attendance::class , 'employee_id');
    // }

    public function leaves()
    {
        return $this->hasMany(Leave::class, 'employeeId');
    }

    public function loans()
    {
        return $this->hasMany(Loan::class, 'employeeId');
    }

    public function messDeposits()
    {
        return $this->hasMany(MessDeposit::class, 'employeeId');
    }

    public function employeeFacility()
    {
        return $this->hasOne(EmployeeFacility::class, 'employeeId');
    }


    public function createBy()
    {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy()
    {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
}
