<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewHolidayWorkLog extends Model
{
  use SoftDeletes;

  protected $table = 'new_holiday_work_logs';

  protected $fillable = [
    'employeeId','holidayId','workDate','hours','note',
    'crBy','appBy','status','approved_at'
  ];

  protected $casts = [
    'workDate'     => 'date:Y-m-d',
    'hours'        => 'decimal:2',
    'approved_at'  => 'datetime:Y-m-d H:i:s',
  ];

  public function employee(){
    return $this->belongsTo(Employee::class, 'employeeId');
}

public function holiday(){
    return $this->belongsTo(Holiday::class, 'holidayId');
}

public function createdBy() {
    return $this->hasOne(User::class, 'id', 'crBy');
}

public function approvedBy() {
    return $this->hasOne(User::class, 'id', 'appBy');
}

}
