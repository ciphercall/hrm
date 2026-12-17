<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MobileBiometricPunchAuthorization extends Model
{
    protected $table = 'mobile_biometric_punch_authorizations';

    protected $guarded = ['id'];

    protected $casts = [
        'authorizedAt' => 'datetime',
        'expiresAt' => 'datetime',
        'consumedAt' => 'datetime',
    ];

    public function scopeUsable($query)
    {
        return $query
            ->whereNull('consumedAt')
            ->where('expiresAt', '>', now());
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }
}
