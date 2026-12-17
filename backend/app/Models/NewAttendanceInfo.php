<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewAttendanceInfo extends Model
{
  use SoftDeletes;

  protected $table = 'new_attendance_infos';

  protected $fillable = [
    'oldAttendanceId',
    'companyId','sectorId','shiftId','attDate',
    'presentCount','absentCount','leaveCount','holidayCount',
    'source','crBy','appBy','status','approved_at',
  ];

  protected $casts = [
    'attDate' => 'date',
    'approved_at' => 'datetime',
  ];

  public function details()
  {
    return $this->hasMany(NewAttendanceDetail::class, 'newAttendanceId');
  }
}
