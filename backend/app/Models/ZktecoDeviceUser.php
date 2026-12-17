<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ZktecoDeviceUser extends Model
{
    protected $table = 'zkteco_device_users';

    protected $fillable = [
        'device_sn',
        'employeeId',
        'pin',
        'name',
        'privilege',
        'card_no',
        'group_id',
        'disabled',
        'device_password',
        'face_template',
        'fingerprint_template',
    ];

    protected $casts = [
        'disabled' => 'boolean',
        'device_password' => 'encrypted',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }
}
