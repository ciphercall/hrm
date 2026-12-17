<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmployeeTransfer extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function company(){
        return $this->hasOne(Company::class,'id', 'companyId');
    }
    public function employee(){
        return $this->hasOne(Employee::class,'id', 'employeeId');
    }

    public function department(){
        return $this->hasOne(Department::class,'id', 'departmentId');
    }
    public function designation(){
        return $this->hasOne(Designation::class,'id','designationId');
    }
    public function sector(){
        return $this->hasOne(Sector::class,'id','sectorId');
    }
    public function shift(){
        return $this->hasOne(Shift::class,'id','shiftId');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }
}