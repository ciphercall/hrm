<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewLeaveStock extends Model
{
  use SoftDeletes;

  protected $table = 'new_leave_stocks';

  protected $fillable = [
    'employeeId','newLeaveYearId','newLeaveTypeId',
    'earned','used','adjusted','balance','lastUpdated'
  ];

  protected $casts = [
    'earned'   => 'decimal:2',
    'used'     => 'decimal:2',
    'adjusted' => 'decimal:2',
    'balance'  => 'decimal:2',
    'lastUpdated' => 'date:Y-m-d',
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

}
