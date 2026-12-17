<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NewAttendanceLog extends Model
{
  protected $table = 'new_attendance_logs';

  protected $fillable = [
    'employeeId','logTime','deviceId','source',
  ];

  protected $casts = [
    'logTime' => 'datetime:Y-m-d H:i:s',
  ];

  public function employee(){
    return $this->belongsTo(Employee::class, 'employeeId');
  }
}
