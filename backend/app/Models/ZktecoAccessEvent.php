<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ZktecoAccessEvent extends Model
{
    protected $table = 'zkteco_access_events';

    protected $fillable = [
        'event_hash',
        'raw_log_id',
        'device_sn',
        'employee_id',
        'pin',
        'event_time',
        'event_code',
        'event_label',
        'event_category',
        'door_number',
        'in_out_status',
        'in_out_label',
        'verify_type',
        'verify_label',
        'event_index',
        'mask_detected',
        'mask_flag',
        'temperature',
        'source',
        'payload',
        'recorded_at',
    ];

    protected $casts = [
        'event_time' => 'datetime',
        'recorded_at' => 'datetime',
        'mask_detected' => 'boolean',
        'temperature' => 'float',
        'payload' => 'array',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }

    public function rawLog()
    {
        return $this->belongsTo(ZktecoRawLog::class, 'raw_log_id');
    }
}