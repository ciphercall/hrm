<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Builder;
use App\Models\EmployeeFacility;
use App\Models\FaceRegistrationAndroid;
use App\Models\NewAttendanceDevice;
use App\Models\NewAttendanceRequest;
use App\Models\Sector;
use App\Models\User;
use App\Models\ZktecoRawLog;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class AttendanceDeviceRegistryService
{
    public function syncKnownDevices(): void
    {
        $zktecoLogs = ZktecoRawLog::query()
            ->whereNotNull('device_sn')
            ->where('device_sn', '!=', '')
            ->orderByDesc('id')
            ->get(['device_sn', 'ip', 'query_params', 'raw_body', 'created_at']);

        $seenZkteco = [];
        foreach ($zktecoLogs as $log) {
            $deviceSn = trim((string) $log->device_sn);
            if ($deviceSn === '' || isset($seenZkteco[$deviceSn])) {
                continue;
            }

            $seenZkteco[$deviceSn] = true;
            $query = is_array($log->query_params) ? $log->query_params : [];

            $this->registerZktecoDevice($deviceSn, [
                'ipAddress' => $log->ip,
                'model' => $query['DeviceType'] ?? null,
                'deviceName' => $this->extractOptionValue((string) $log->raw_body, 'DeviceName') ?: $deviceSn,
                'lastSyncAt' => $log->created_at,
                'meta' => [
                    'source' => 'zkteco_raw_logs',
                ],
            ]);
        }

        $androidFaces = FaceRegistrationAndroid::query()
            ->where(function ($query) {
                $query->whereNotNull('deviceCode')
                    ->orWhereNotNull('deviceSn');
            })
            ->orderByDesc('id')
            ->get();

        foreach ($androidFaces as $face) {
            $identifier = trim((string) ($face->deviceCode ?: $face->deviceSn));
            if ($identifier === '') {
                continue;
            }

            $this->registerAndroidDevice(null, [
                'employeeId' => (int) $face->employeeId,
                'deviceIdentifier' => $identifier,
                'deviceName' => $face->deviceCode ?: $face->deviceSn,
                'deviceModel' => null,
                'deviceVendor' => 'Android',
                'lastSyncAt' => $face->updated_at,
            ]);
        }
    }

    public function registerAndroidDevice(?User $actor, array $payload): ?NewAttendanceDevice
    {
        $employeeId = is_numeric($payload['employeeId'] ?? null)
            ? (int) $payload['employeeId']
            : (is_numeric($actor?->employeeId) ? (int) $actor->employeeId : null);

        $identifier = trim((string) ($payload['deviceIdentifier'] ?? ''));
        if ($identifier === '' && $employeeId) {
            $identifier = 'android-employee-' . $employeeId;
        }
        if ($identifier === '') {
            return null;
        }

        $facility = $employeeId ? $this->resolveFacility($employeeId) : null;

        return $this->upsertDevice('android', $identifier, [
            'companyId' => $facility?->companyId,
            'sectorId' => $facility?->sectorId,
            'ownerEmployeeId' => $employeeId,
            'deviceName' => $payload['deviceName'] ?? $payload['deviceModel'] ?? 'Android Attendance App',
            'model' => $payload['deviceModel'] ?? null,
            'vendor' => $payload['deviceVendor'] ?? 'Android',
            'ipAddress' => $payload['ipAddress'] ?? null,
            'address' => $payload['address'] ?? null,
            'lastSyncAt' => $payload['lastSyncAt'] ?? now(),
            'crBy' => $actor?->id,
            'meta' => [
                'source' => 'android',
            ],
        ]);
    }

    public function registerZktecoDevice(string $deviceSn, array $payload = []): ?NewAttendanceDevice
    {
        $identifier = trim($deviceSn);
        if ($identifier === '') {
            return null;
        }

        return $this->upsertDevice('zkteco', $identifier, [
            'deviceName' => $payload['deviceName'] ?? $identifier,
            'model' => $payload['model'] ?? null,
            'vendor' => $payload['vendor'] ?? 'ZKTeco',
            'ipAddress' => $payload['ipAddress'] ?? null,
            'port' => $payload['port'] ?? null,
            'lastSyncAt' => $payload['lastSyncAt'] ?? now(),
            'meta' => array_filter([
                'source' => 'zkteco',
                'raw' => $payload['meta'] ?? null,
            ]),
        ]);
    }

    public function approve(NewAttendanceDevice $device, User $actor, int $sectorId): NewAttendanceDevice
    {
        $sector = $this->resolveApprovedSector($sectorId);
        $this->ensureSectorAssignmentAllowed($device, (int) $sector->id);

        $device->sectorId = (int) $sector->id;
        $device->status = 'approved';
        $device->active = true;
        $device->appBy = $actor->id;
        $device->approvedAt = now();
        $device->save();

        return $device->fresh(['ownerEmployee', 'approver', 'sector']);
    }

    public function reject(NewAttendanceDevice $device, User $actor): NewAttendanceDevice
    {
        $device->status = 'rejected';
        $device->active = false;
        $device->appBy = $actor->id;
        $device->approvedAt = null;
        $device->save();

        return $device->fresh(['ownerEmployee', 'approver', 'sector']);
    }

    public function ignore(NewAttendanceDevice $device, User $actor, ?string $reason = null): NewAttendanceDevice
    {
        $meta = $device->meta ?? [];
        $meta['ignoredReason'] = $reason ?: 'removed_from_registry';
        $meta['ignoredByUserId'] = $actor->id;
        $meta['ignoredAt'] = now()->toDateTimeString();

        $device->status = 'ignored';
        $device->active = false;
        $device->appBy = $actor->id;
        $device->ignoredBy = $actor->id;
        $device->ignoredAt = now();
        $device->meta = $meta;
        $device->save();

        return $device->fresh(['ownerEmployee', 'approver', 'sector']);
    }

    public function approvedZktecoDevices(?int $sectorId = null): Collection
    {
        return NewAttendanceDevice::query()
            ->with('sector:id,name')
            ->where('deviceType', 'zkteco')
            ->where('status', 'approved')
            ->where('active', true)
            ->whereNull('ignoredAt')
            ->whereNotNull('sectorId')
            ->when($sectorId, fn (Builder $query) => $query->where('sectorId', $sectorId))
            ->orderBy('deviceName')
            ->orderBy('deviceIdentifier')
            ->get();
    }

    public function assertAttendanceRequestApprovalAllowed(NewAttendanceRequest $request): void
    {
        $status = $this->deviceApprovalStateForAttendanceRequest($request);
        if ($status['eligible']) {
            return;
        }

        throw ValidationException::withMessages([
            'device' => [$status['message']],
        ]);
    }

    public function deviceApprovalStateForAttendanceRequest(NewAttendanceRequest $request): array
    {
        $expectedSectorId = is_numeric($request->sectorId) ? (int) $request->sectorId : null;
        $sources = $this->extractRequestDeviceSources($request);

        if ($sources->isEmpty()) {
            return [
                'eligible' => true,
                'code' => 'not_applicable',
                'message' => null,
                'sources' => [],
            ];
        }

        foreach ($sources as $source) {
            $device = NewAttendanceDevice::query()
                ->with('sector:id,name')
                ->where('deviceType', $source['deviceType'])
                ->where('deviceIdentifier', $source['deviceIdentifier'])
                ->whereNull('ignoredAt')
                ->latest('id')
                ->first();

            $label = $source['label'];

            if (! $device) {
                return [
                    'eligible' => false,
                    'code' => 'missing_registry_device',
                    'message' => "Attendance cannot be approved until {$label} is added to the attendance device registry.",
                    'sources' => $sources->values()->all(),
                ];
            }

            if (strtolower((string) $device->status) !== 'approved' || ! $device->active) {
                return [
                    'eligible' => false,
                    'code' => 'device_not_approved',
                    'message' => "Attendance cannot be approved until {$label} is approved in the attendance device registry.",
                    'sources' => $sources->values()->all(),
                ];
            }

            if (! $device->sectorId) {
                return [
                    'eligible' => false,
                    'code' => 'missing_sector_assignment',
                    'message' => "Attendance cannot be approved until {$label} is assigned to a sector.",
                    'sources' => $sources->values()->all(),
                ];
            }

            if ($expectedSectorId && (int) $device->sectorId !== $expectedSectorId) {
                $deviceSector = trim((string) ($device->sector?->name ?? ('Sector #' . $device->sectorId)));

                return [
                    'eligible' => false,
                    'code' => 'sector_mismatch',
                    'message' => "Attendance cannot be approved because {$label} is assigned to {$deviceSector}, not the employee request sector.",
                    'sources' => $sources->values()->all(),
                ];
            }
        }

        return [
            'eligible' => true,
            'code' => 'ready',
            'message' => null,
            'sources' => $sources->values()->all(),
        ];
    }

    private function upsertDevice(string $deviceType, string $identifier, array $attributes): NewAttendanceDevice
    {
        $deviceCode = $this->makeDeviceCode($deviceType, $identifier);

        $device = NewAttendanceDevice::withTrashed()->firstOrNew([
            'deviceCode' => $deviceCode,
        ]);

        if ($device->ignoredAt) {
            return $device;
        }

        if (method_exists($device, 'trashed') && $device->trashed()) {
            $device->restore();
        }

        if (! $device->exists) {
            $device->status = 'pending';
            $device->active = true;
        }

        $device->deviceType = $deviceType;
        $device->deviceIdentifier = $identifier;
        $device->companyId = $attributes['companyId'] ?? $device->companyId;
        $device->sectorId = $attributes['sectorId'] ?? $device->sectorId;
        $device->ownerEmployeeId = $attributes['ownerEmployeeId'] ?? $device->ownerEmployeeId;
        $device->deviceName = $attributes['deviceName'] ?? $device->deviceName ?? $identifier;
        $device->ipAddress = $attributes['ipAddress'] ?? $device->ipAddress;
        $device->port = $attributes['port'] ?? $device->port;
        $device->model = $attributes['model'] ?? $device->model;
        $device->vendor = $attributes['vendor'] ?? $device->vendor;
        $device->lat = $attributes['lat'] ?? $device->lat;
        $device->lng = $attributes['lng'] ?? $device->lng;
        $device->address = $attributes['address'] ?? $device->address;
        $device->crBy = $attributes['crBy'] ?? $device->crBy;
        $device->lastSyncAt = $attributes['lastSyncAt'] ?? now();

        $mergedMeta = array_merge($device->meta ?? [], $attributes['meta'] ?? []);
        if (! empty($mergedMeta)) {
            $device->meta = $mergedMeta;
        }

        $device->save();

        if ($deviceType === 'android' && ! empty($device->ownerEmployeeId)) {
            $this->collapseAndroidOwnerDuplicates($device);
        }

        return $device;
    }

    private function ensureSectorAssignmentAllowed(NewAttendanceDevice $device, int $sectorId): void
    {
        if ($device->deviceType !== 'zkteco') {
            return;
        }

        $conflict = NewAttendanceDevice::query()
            ->where('deviceType', 'zkteco')
            ->where('status', 'approved')
            ->where('active', true)
            ->where('sectorId', $sectorId)
            ->whereNull('ignoredAt')
            ->where('id', '!=', $device->id)
            ->first();

        if (! $conflict) {
            return;
        }

        $label = $conflict->deviceName ?: $conflict->deviceIdentifier ?: $conflict->deviceCode;

        throw ValidationException::withMessages([
            'sectorId' => ["This sector already has an approved ZKTeco device assigned: {$label}. Only one ZKTeco device can be assigned to a sector."],
        ]);
    }

    private function resolveApprovedSector(int $sectorId): Sector
    {
        $sector = Sector::query()
            ->where('status', 'approved')
            ->find($sectorId);

        if ($sector) {
            return $sector;
        }

        throw ValidationException::withMessages([
            'sectorId' => ['Select a valid approved sector before approving the device.'],
        ]);
    }

    private function extractRequestDeviceSources(NewAttendanceRequest $request): Collection
    {
        $sources = collect([
            [
                'deviceType' => strtolower(trim((string) $request->requestedInDeviceType)),
                'deviceIdentifier' => $request->requestedInDeviceIdentifier,
            ],
            [
                'deviceType' => strtolower(trim((string) $request->requestedOutDeviceType)),
                'deviceIdentifier' => $request->requestedOutDeviceIdentifier,
            ],
            [
                'deviceType' => strtolower(trim((string) $request->deviceType)),
                'deviceIdentifier' => $request->deviceIdentifier,
            ],
        ]);

        return $sources
            ->map(function (array $source) {
                $deviceType = $source['deviceType'];
                $deviceIdentifier = trim((string) ($source['deviceIdentifier'] ?? ''));

                if (! in_array($deviceType, ['android', 'zkteco'], true) || $deviceIdentifier === '') {
                    return null;
                }

                if ($deviceType === 'zkteco') {
                    $deviceIdentifier = $this->normalizeZktecoDeviceIdentifier($deviceIdentifier);
                }

                if ($deviceIdentifier === '' || $deviceIdentifier === 'multiple') {
                    return null;
                }

                $label = $deviceType === 'zkteco'
                    ? 'ZKTeco device ' . $deviceIdentifier
                    : 'smartphone ' . $deviceIdentifier;

                return [
                    'deviceType' => $deviceType,
                    'deviceIdentifier' => $deviceIdentifier,
                    'label' => $label,
                ];
            })
            ->filter()
            ->unique(fn (array $source) => $source['deviceType'] . '|' . $source['deviceIdentifier'])
            ->values();
    }

    private function normalizeZktecoDeviceIdentifier(string $identifier): string
    {
        $value = trim($identifier);
        if ($value === '') {
            return '';
        }

        $parts = explode(':', $value, 2);

        return trim((string) ($parts[0] ?? ''));
    }

    private function collapseAndroidOwnerDuplicates(NewAttendanceDevice $device): void
    {
        NewAttendanceDevice::query()
            ->where('deviceType', 'android')
            ->where('ownerEmployeeId', $device->ownerEmployeeId)
            ->where('id', '!=', $device->id)
            ->whereNull('ignoredAt')
            ->where(function (Builder $query) use ($device) {
                $query->whereNull('deviceIdentifier')
                    ->orWhere('deviceIdentifier', '!=', $device->deviceIdentifier);
            })
            ->get()
            ->each(function (NewAttendanceDevice $duplicate) use ($device) {
                $meta = $duplicate->meta ?? [];
                $meta['ignoredReason'] = 'replaced_by_latest_owner_device';
                $meta['replacementDeviceCode'] = $device->deviceCode;
                $meta['replacementDeviceIdentifier'] = $device->deviceIdentifier;
                $duplicate->status = 'ignored';
                $duplicate->active = false;
                $duplicate->ignoredAt = now();
                $duplicate->meta = $meta;
                $duplicate->save();
            });
    }

    private function resolveFacility(int $employeeId): ?EmployeeFacility
    {
        return EmployeeFacility::query()
            ->where('employeeId', $employeeId)
            ->whereIn('status', ['approved', 'Approved'])
            ->latest('id')
            ->first();
    }

    private function makeDeviceCode(string $deviceType, string $identifier): string
    {
        $normalized = preg_replace('/[^A-Za-z0-9_-]/', '-', trim($identifier)) ?: md5($identifier);
        $prefix = strtoupper($deviceType);

        return substr($prefix . '-' . $normalized, 0, 64);
    }

    private function extractOptionValue(string $body, string $key): ?string
    {
        if ($body === '') {
            return null;
        }

        if (preg_match('/(?:~)?' . preg_quote($key, '/') . '=([^,\r\n]+)/i', $body, $matches)) {
            return trim($matches[1]);
        }

        return null;
    }
}