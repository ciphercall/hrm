<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewLeaveLedger extends Model
{
  use SoftDeletes;

  protected $table = 'new_leave_ledgers';

  protected $fillable = [
    'employeeId','newLeaveYearId','newLeaveTypeId',
    'trxDate','trxType','days',
    'refTable','refId','note','crBy'
  ];

  protected $casts = [
    'trxDate' => 'date:Y-m-d',
    'days'    => 'decimal:2',
  ];

    public function employee(){
        return $this->belongsTo(Employee::class, 'employeeId');
    }
    public function newLeaveYear(){
        return $this->belongsTo(NewLeaveYear::class, 'newLeaveYearId');
    }
    public function newLeaveType(){
        return $this->belongsTo(NewLeaveType::class, 'newLeaveTypeId');
    }

    public function createdBy() {
        return $this->hasOne(User::class, 'id', 'crBy');
    }

}
