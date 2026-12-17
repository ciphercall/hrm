<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MobileBiometricCredential extends Model
{
    use HasFactory;

    protected $table = 'mobile_biometric_credentials';

    protected $guarded = ['id'];

    protected $hidden = ['publicKey', 'secretHash'];

    protected $casts = [
        'enrolledAt' => 'datetime',
        'lastUsedAt' => 'datetime',
        'revokedAt' => 'datetime',
        'lastUsedLatitude' => 'float',
        'lastUsedLongitude' => 'float',
        'lastUsedAccuracyMeters' => 'float',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'userId');
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function isActive(): bool
    {
        return strtolower((string) $this->status) === 'active';
    }

    public function toMobilePayload(): array
    {
        return [
            'id' => $this->id,
            'employeeId' => (int) $this->employeeId,
            'credentialId' => $this->credentialId,
            'platform' => $this->platform,
            'method' => $this->method ?: 'fingerprint',
            'deviceIdentifier' => $this->deviceIdentifier,
            'keyAlias' => $this->keyAlias,
            'algorithm' => $this->algorithm,
            'appVersion' => $this->appVersion,
            'sdkVersion' => $this->sdkVersion,
            'status' => $this->status,
            'enrolledAt' => $this->enrolledAt?->toIso8601String(),
            'lastUsedAt' => $this->lastUsedAt?->toIso8601String(),
            'lastUsedLatitude' => $this->lastUsedLatitude,
            'lastUsedLongitude' => $this->lastUsedLongitude,
            'lastUsedAccuracyMeters' => $this->lastUsedAccuracyMeters,
            'revokedAt' => $this->revokedAt?->toIso8601String(),
            'revokeReason' => $this->revokeReason,
        ];
    }

    public static function preferencesFrom($stored): array
    {
        $prefs = is_array($stored) ? $stored : [];
        $login = is_array($prefs['login'] ?? null) ? $prefs['login'] : [];
        $checkin = is_array($prefs['checkin'] ?? null) ? $prefs['checkin'] : [];

        return [
            'login' => [
                'face' => (bool) ($login['face'] ?? false),
                'fingerprint' => (bool) ($login['fingerprint'] ?? false),
            ],
            'checkin' => [
                'face' => (bool) ($checkin['face'] ?? false),
                'fingerprint' => (bool) ($checkin['fingerprint'] ?? false),
            ],
        ];
    }

    public static function defaultPreferences(): array
    {
        return self::preferencesFrom(null);
    }
}
