<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewAttendanceRequest extends Model
{
    use SoftDeletes;

    protected $table = 'new_attendance_requests';

    protected $fillable = [
        'companyId',
        'sectorId',
        'shiftId',
        'employeeId',
        'attDate',
        'requestType',
        'deviceType',
        'deviceIdentifier',
        'requestedInDeviceType',
        'requestedInDeviceIdentifier',
        'requestedOutDeviceType',
        'requestedOutDeviceIdentifier',
        'requestedInBiometricMethod',
        'requestedOutBiometricMethod',
        'supervisorEmployeeId',
        'requestedInTime',
        'requestedOutTime',
        'lat',
        'lng',
        'address',
        'requestedInLat',
        'requestedInLng',
        'requestedInAddress',
        'requestedOutLat',
        'requestedOutLng',
        'requestedOutAddress',
        'photoPath',
        'reason',
        'lateMinutes',
        'outsideWindow',
        'timeSource',
        'gpsAccuracyMeters',
        'integrityFlags',
        'status',
        'supervisorStatus',
        'supervisorApprovedBy',
        'supervisorActionAt',
        'supervisorRemarks',
        'hrStatus',
        'hrApprovedBy',
        'hrActionAt',
        'hrRemarks',
        'crBy',
        'appBy',
        'approved_at',
        'attendanceLogInId',
        'attendanceLogOutId',
        'mirrored_at',
    ];

    protected $casts = [
        'attDate' => 'date',
        'requestedInTime' => 'datetime',
        'requestedOutTime' => 'datetime',
        'supervisorActionAt' => 'datetime',
        'hrActionAt' => 'datetime',
        'approved_at' => 'datetime',
        'lateMinutes' => 'integer',
        'outsideWindow' => 'boolean',
        'gpsAccuracyMeters' => 'float',
        'requestedInLat' => 'float',
        'requestedInLng' => 'float',
        'requestedOutLat' => 'float',
        'requestedOutLng' => 'float',
        'integrityFlags' => 'array',
        'mirrored_at' => 'datetime',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'crBy');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'appBy');
    }

    public function supervisorEmployee()
    {
        return $this->belongsTo(Employee::class, 'supervisorEmployeeId');
    }

    public function sector()
    {
        return $this->belongsTo(Sector::class, 'sectorId');
    }

    public function supervisorApprovedByUser()
    {
        return $this->belongsTo(User::class, 'supervisorApprovedBy');
    }

    public function hrApprovedByUser()
    {
        return $this->belongsTo(User::class, 'hrApprovedBy');
    }
}
