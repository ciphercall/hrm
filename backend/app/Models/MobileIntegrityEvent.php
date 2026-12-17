<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * One integrity complaint reported by the Android app (mock location, shifted
 * clock, implausible jump) or detected server-side (device time drift).
 */
class MobileIntegrityEvent extends Model
{
    /** Accepted `type` values; the app may add more only by updating this list. */
    public const TYPES = [
        'gps_mock',
        'mock_location_app',
        'time_drift',
        'clock_jump',
        'implausible_jump',
    ];

    protected $table = 'mobile_integrity_events';

    protected $guarded = ['id'];

    protected $casts = [
        'detail' => 'array',
        'clientInternetTime' => 'datetime',
        'deviceTime' => 'datetime',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }
}
