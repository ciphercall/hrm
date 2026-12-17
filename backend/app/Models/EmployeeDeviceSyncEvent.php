<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmployeeDeviceSyncEvent extends Model
{
    public const EVENT_APPROVED = 'approved';

    public const EVENT_TERMINATED = 'terminated';

    public const STATUS_PENDING = 'pending';

    public const STATUS_SENT = 'sent';

    public const STATUS_FAILED = 'failed';

    protected $table = 'employee_device_sync_events';

    protected $fillable = [
        'request_id',
        'employee_id',
        'event',
        'payload',
        'status',
        'attempts',
        'last_error',
        'device_report',
        'sent_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'device_report' => 'array',
        'attempts' => 'integer',
        'sent_at' => 'datetime',
    ];
}
