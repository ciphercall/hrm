<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class FaceRegistrationAndroid extends Model
{
    use SoftDeletes;

    protected $table = 'face_registration_android';

    protected $fillable = [
        'companyId',
        'sectorId',
        'employeeId',
        'zktecoPin',
        'deviceCode',
        'deviceSn',
        'registrationVersion',
        'captureCount',
        'template_version',
        'avgEmbeddingEnc',
        'captureEmbeddingsEnc',
        'adaptiveEmbeddingsEnc',
        'registrationQuality',
        'appVersion',
        'sdkVersion',
        'registeredAt',
        'lastVerifiedAt',
        'verifyCount',
        'status',
        'isPrimary',
        'revokedAt',
        'revokeReason',
        'crBy',
        'appBy',
    ];

    protected $casts = [
        'registrationQuality' => 'array',
        'registeredAt' => 'datetime',
        'lastVerifiedAt' => 'datetime',
        'revokedAt' => 'datetime',
        'isPrimary' => 'boolean',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employeeId');
    }

    public function scopeActivePrimary($query)
    {
        return $query
            ->where('status', 'active')
            ->where('isPrimary', true);
    }

    public function toMobilePayload(): array
    {
        return [
            'id' => $this->id,
            'employeeId' => $this->employeeId,
            'registrationVersion' => (int) ($this->registrationVersion ?? 1),
            'captureCount' => (int) ($this->captureCount ?? 0),
            // The embedding-pipeline version the client built the template with.
            // 0 = unknown (rows written before the column existed).
            'templateVersion' => (int) ($this->template_version ?? 0),
            'avgEmbedding' => self::decodeEmbeddingBlob($this->avgEmbeddingEnc),
            'captureEmbeddings' => self::decodeEmbeddingBlob($this->captureEmbeddingsEnc),
            'adaptiveEmbeddings' => self::decodeEmbeddingBlob($this->adaptiveEmbeddingsEnc),
            'registrationQuality' => $this->registrationQuality,
            'registeredAt' => $this->registeredAt?->toIso8601String(),
            'lastVerifiedAt' => $this->lastVerifiedAt?->toIso8601String(),
            'verifyCount' => (int) ($this->verifyCount ?? 0),
            'status' => $this->status,
            'isPrimary' => (bool) $this->isPrimary,
        ];
    }

    public static function encodeEmbeddingBlob($value): ?string
    {
        if ($value === null) {
            return null;
        }

        $json = json_encode($value);
        if ($json === false) {
            return null;
        }

        return base64_encode($json);
    }

    public static function decodeEmbeddingBlob(?string $encoded)
    {
        if ($encoded === null || trim($encoded) === '') {
            return null;
        }

        $decoded = base64_decode($encoded, true);
        if ($decoded === false) {
            return null;
        }

        $json = json_decode($decoded, true);
        return is_array($json) ? $json : null;
    }
}
