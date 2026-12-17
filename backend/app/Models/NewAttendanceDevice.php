<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NewAttendanceDevice extends Model
{
    use SoftDeletes;

    protected $table = 'new_attendance_devices';

    protected $fillable = [
        'companyId',
        'sectorId',
        'deviceType',
        'ownerEmployeeId',
        'deviceCode',
        'deviceIdentifier',
        'deviceName',
        'ipAddress',
        'port',
        'model',
        'vendor',
        'meta',
        'lat',
        'lng',
        'address',
        'active',
        'lastSyncAt',
        'crBy',
        'appBy',
        'status',
        'approvedAt',
        'ignoredAt',
        'ignoredBy',
    ];

    protected $casts = [
        'active' => 'boolean',
        'lastSyncAt' => 'datetime',
        'approvedAt' => 'datetime',
        'ignoredAt' => 'datetime',
        'meta' => 'array',
    ];

    public function ownerEmployee()
    {
        return $this->belongsTo(Employee::class, 'ownerEmployeeId');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'appBy');
    }

    public function sector()
    {
        return $this->belongsTo(Sector::class, 'sectorId');
    }
}