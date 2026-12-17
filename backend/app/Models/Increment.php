<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Increment extends Model
{
    use HasFactory;
    protected $guarded = ['id'];

    public function employee(){
        return $this->hasOne(Employee::class,'id', 'employeeId');
    }

    public function company(){
        return $this->hasOne(Company::class,'id', 'companyId');
    }

    public function sector(){
        return $this->hasOne(Sector::class,'id','sectorId');
    }

    public function designation(){
        return $this->hasOne(Designation::class,'id','newDeg');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }

}