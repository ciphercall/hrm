<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewAttendanceDetail extends Model
{
  use SoftDeletes;

  protected $table = 'new_attendance_details';

  protected $fillable = [
    'newAttendanceId','sectorId','employeeId','attDate',
    'newLeaveTypeId','attendanceType',
    'inTime','outTime',
    'workMinutes','lateMinutes','earlyLeaveMinutes','overtimeMinutes',
    'holidayId','source','meditation','note',
    'refTable','refId','status',
  ];

  protected $casts = [
    'attDate' => 'date',
    'inTime'  => 'datetime',
    'outTime' => 'datetime',
  ];

  public function info()
  {
    return $this->belongsTo(NewAttendanceInfo::class, 'newAttendanceId');
  }
}
