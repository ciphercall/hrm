<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MobileBiometricChallenge extends Model
{
    protected $table = 'mobile_biometric_challenges';

    protected $guarded = ['id'];

    protected $casts = [
        'expiresAt' => 'datetime',
        'consumedAt' => 'datetime',
    ];

    public function scopeUsable($query)
    {
        return $query
            ->whereNull('consumedAt')
            ->where('expiresAt', '>', now());
    }
}
