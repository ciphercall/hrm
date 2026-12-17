<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;


class Leave extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function employee(){
        return $this->hasOne(Employee::class,'id','employeeId');
    }
    public function leaveType(){
        return $this->hasOne(LeaveType::class,'id','leaveTypeId');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

    public function approvedBy() {
        return $this->hasOne(User::class, 'id', 'appBy');
    }


}