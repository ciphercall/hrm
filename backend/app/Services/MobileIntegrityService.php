<?php

namespace App\Services;

use App\Models\MobileIntegrityEvent;
use App\Models\NewAttendanceDevice;
use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * Writes attendance-integrity evidence and mirrors the newest flag onto the
 * device registry row so the SPA can show which phone is suspect.
 */
class MobileIntegrityService
{
    /**
     * @param  array{employeeId?: int|null, deviceIdentifier: string, type: string, detail?: array|null, clientInternetTime?: mixed, deviceTime?: mixed, ip?: string|null}  $payload
     */
    public function record(array $payload, ?Request $request = null): MobileIntegrityEvent
    {
        $request = $request ?: request();

        return MobileIntegrityEvent::query()->create([
            'employeeId' => isset($payload['employeeId']) && is_numeric($payload['employeeId'])
                ? (int) $payload['employeeId']
                : null,
            'deviceIdentifier' => trim((string) ($payload['deviceIdentifier'] ?? '')),
            'type' => (string) ($payload['type'] ?? ''),
            'detail' => $payload['detail'] ?? null,
            'clientInternetTime' => $this->toDateTime($payload['clientInternetTime'] ?? null),
            'deviceTime' => $this->toDateTime($payload['deviceTime'] ?? null),
            'ip' => $payload['ip'] ?? $request?->ip(),
        ]);
    }

    /**
     * Merge `meta.integrityFlaggedAt` into the registry row of that device
     * without touching any other meta key (the registry and the ZKTeco sync
     * both keep bookkeeping there).
     */
    public function flagDevice(string $deviceIdentifier, ?Carbon $at = null): void
    {
        $identifier = trim($deviceIdentifier);
        if ($identifier === '') {
            return;
        }

        $device = NewAttendanceDevice::query()
            ->where('deviceIdentifier', $identifier)
            ->whereNull('ignoredAt')
            ->latest('id')
            ->first();

        if (! $device) {
            return;
        }

        $meta = $device->meta ?? [];
        $meta['integrityFlaggedAt'] = ($at ?: now())->toDateTimeString();

        $device->meta = $meta;
        $device->save();
    }

    private function toDateTime($value): ?Carbon
    {
        if ($value === null || $value === '') {
            return null;
        }

        try {
            return $value instanceof Carbon ? $value : Carbon::parse((string) $value);
        } catch (\Throwable $e) {
            return null;
        }
    }
}
