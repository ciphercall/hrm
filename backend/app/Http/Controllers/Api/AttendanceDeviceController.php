<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FaceRegistrationAndroid;
use App\Models\MobileBiometricCredential;
use App\Models\NewAttendanceDevice;
use App\Models\NewAttendanceRequest;
use App\Models\User;
use App\Models\ZktecoDeviceUser;
use App\Services\AttendanceDeviceRegistryService;
use App\Services\AttendanceRequestWorkflowService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AttendanceDeviceController extends Controller
{
    public function __construct(
        private AttendanceDeviceRegistryService $deviceRegistryService,
        private AttendanceRequestWorkflowService $workflowService
    ) {
    }

    public function index(Request $request)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can manage attendance devices.'], 403);
        }

        $this->deviceRegistryService->syncKnownDevices();

        $query = NewAttendanceDevice::query()
            ->with(['ownerEmployee:id,emp_id,first_name,last_name', 'approver:id,name', 'sector:id,name'])
            ->whereNull('ignoredAt')
            ->orderByDesc('lastSyncAt')
            ->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', strtolower((string) $request->status));
        }

        if ($request->filled('deviceType')) {
            $query->where('deviceType', strtolower((string) $request->deviceType));
        }

        $rows = $query->paginate((int) ($request->limit ?? 25));

        return response()->json([
            'message' => 'Attendance devices fetched successfully.',
            'data' => collect($rows->items())->map(fn (NewAttendanceDevice $row) => $this->transformDevice($row))->values(),
            'meta' => [
                'total' => $rows->total(),
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
                'per_page' => $rows->perPage(),
            ],
        ]);
    }

    public function approve(Request $request, int $id)
    {
        $validated = $request->validate([
            'sectorId' => ['required', 'integer', 'min:1'],
        ]);

        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can approve devices.'], 403);
        }

        $device = NewAttendanceDevice::query()->findOrFail($id);
        $device = $this->deviceRegistryService->approve($device, $user, (int) $validated['sectorId']);

        return response()->json([
            'message' => 'Attendance device approved successfully.',
            'data' => $this->transformDevice($device),
        ]);
    }

    public function reject(int $id)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can reject devices.'], 403);
        }

        $device = NewAttendanceDevice::query()->findOrFail($id);
        $device = $this->deviceRegistryService->reject($device, $user);

        return response()->json([
            'message' => 'Attendance device rejected successfully.',
            'data' => $this->transformDevice($device),
        ]);
    }

    public function destroy(int $id)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can remove devices from the registry.'], 403);
        }

        $device = NewAttendanceDevice::query()->findOrFail($id);
        $device = $this->deviceRegistryService->ignore($device, $user, 'removed_from_registry');

        return response()->json([
            'message' => 'Attendance device removed from the registry successfully.',
            'data' => $this->transformDevice($device),
        ]);
    }

    public function faces(Request $request)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can view face registrations.'], 403);
        }

        $rows = FaceRegistrationAndroid::query()
            ->with(['employee:id,emp_id,first_name,last_name'])
            ->orderByDesc('id')
            ->limit((int) ($request->limit ?? 100))
            ->get();

        return response()->json([
            'message' => 'Registered Android faces fetched successfully.',
            'data' => $rows->map(function (FaceRegistrationAndroid $row) {
                return [
                    'id' => $row->id,
                    'employee' => [
                        'id' => $row->employee?->id,
                        'emp_id' => $row->employee?->emp_id,
                        'name' => trim(($row->employee?->first_name ?? '') . ' ' . ($row->employee?->last_name ?? '')),
                    ],
                    'zktecoPin' => $row->zktecoPin,
                    'deviceIdentifier' => $row->deviceCode ?: $row->deviceSn,
                    'deviceName' => $row->deviceCode ?: $row->deviceSn ?: 'Android Attendance App',
                    'registrationVersion' => (int) ($row->registrationVersion ?? 1),
                    'captureCount' => (int) ($row->captureCount ?? 0),
                    'status' => $row->status,
                    'isPrimary' => (bool) $row->isPrimary,
                    'registeredAt' => $row->registeredAt?->format('Y-m-d H:i:s'),
                    'updatedAt' => $row->updated_at?->format('Y-m-d H:i:s'),
                ];
            })->values(),
        ]);
    }

    public function registeredBiometrics(Request $request)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can view mobile biometric credentials.'], 403);
        }

        $rows = MobileBiometricCredential::query()
            ->with(['employee:id,emp_id,first_name,last_name', 'user:id,name,employeeId'])
            ->orderByDesc('id')
            ->limit((int) ($request->limit ?? 100))
            ->get();

        return response()->json([
            'message' => 'Registered mobile biometric credentials fetched successfully.',
            'data' => $rows->map(fn (MobileBiometricCredential $row) => $this->transformBiometricCredential($row))->values(),
        ]);
    }

    public function revokeRegisteredBiometric(Request $request, string $credentialId)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can revoke biometric credentials.'], 403);
        }

        $credential = MobileBiometricCredential::query()
            ->where('credentialId', $credentialId)
            ->first();

        if (! $credential) {
            return response()->json(['message' => 'Biometric credential not found.'], 404);
        }

        $credential->forceFill([
            'status' => 'revoked',
            'revokedAt' => now(),
            'revokeReason' => 'admin_revoked',
        ])->save();

        return response()->json([
            'message' => 'Biometric credential revoked successfully.',
            'data' => $this->transformBiometricCredential($credential->fresh(['employee', 'user'])),
        ]);
    }

    /**
     * Shape consumed by the SPA biometrics tab. `methods`/`fingerprint` mirror
     * the snake_case blocks the face list already emits; `face` stays null
     * because the SPA merges the face registrations itself.
     */
    private function transformBiometricCredential(MobileBiometricCredential $credential): array
    {
        $active = strtolower((string) $credential->status) === 'active';
        $enrolledAt = $credential->enrolledAt?->format('Y-m-d H:i:s');
        $lastUsedAt = $credential->lastUsedAt?->format('Y-m-d H:i:s');

        return [
            'id' => $credential->id,
            'employee' => [
                'id' => $credential->employee?->id,
                'name' => trim(($credential->employee?->first_name ?? '') . ' ' . ($credential->employee?->last_name ?? '')),
                'emp_id' => $credential->employee?->emp_id,
            ],
            'credentialId' => $credential->credentialId,
            'deviceIdentifier' => $credential->deviceIdentifier,
            'platform' => $credential->platform,
            'status' => $credential->status,
            'enrolledAt' => $enrolledAt,
            'lastUsedAt' => $lastUsedAt,
            'methods' => $active ? ['fingerprint'] : [],
            'fingerprint' => [
                'status' => $credential->status,
                'credential_id' => $credential->credentialId,
                'device_identifier' => $credential->deviceIdentifier,
                'algorithm' => $credential->algorithm,
                'enrolled_at' => $enrolledAt,
                'last_used_at' => $lastUsedAt,
            ],
            'face' => null,
            'canRevoke' => $active,
        ];
    }

    private function transformDevice(NewAttendanceDevice $device): array
    {
        $identifier = trim((string) ($device->deviceIdentifier ?: $device->deviceCode));
        $requestCount = $this->countDeviceRequests($device->deviceType, $identifier);
        $faceCount = $device->deviceType === 'android'
            ? FaceRegistrationAndroid::query()
                ->where(function ($query) use ($identifier, $device) {
                    $query->where('deviceCode', $identifier)
                        ->orWhere('deviceSn', $identifier);

                    if ($device->ownerEmployeeId) {
                        $query->orWhere('employeeId', $device->ownerEmployeeId);
                    }
                })
                ->count()
            : 0;

        $registeredUsers = $device->deviceType === 'zkteco'
            ? ZktecoDeviceUser::query()->where('device_sn', $identifier)->count()
            : 0;

        return [
            'id' => $device->id,
            'deviceType' => $device->deviceType,
            'deviceCode' => $device->deviceCode,
            'deviceIdentifier' => $identifier,
            'deviceName' => $device->deviceName ?: $identifier,
            'sector' => $device->sector ? [
                'id' => $device->sector->id,
                'name' => $device->sector->name,
            ] : null,
            'ipAddress' => $device->ipAddress,
            'model' => $device->model,
            'vendor' => $device->vendor,
            'status' => $device->status,
            'active' => (bool) $device->active,
            'lastSeen' => $device->lastSyncAt?->format('Y-m-d H:i:s'),
            'requestCount' => $requestCount,
            'faceCount' => $faceCount,
            'registeredUsers' => $registeredUsers,
            'ownerEmployee' => $device->ownerEmployee ? [
                'id' => $device->ownerEmployee->id,
                'emp_id' => $device->ownerEmployee->emp_id,
                'name' => trim(($device->ownerEmployee->first_name ?? '') . ' ' . ($device->ownerEmployee->last_name ?? '')),
            ] : null,
            'approvedAt' => $device->approvedAt?->format('Y-m-d H:i:s'),
            'approvedBy' => $device->approver?->name,
            'canApprove' => strtolower((string) $device->status) !== 'approved' || ! $device->sectorId,
            'canReject' => strtolower((string) $device->status) !== 'rejected',
            'canRemove' => ! $device->ignoredAt,
            'approvalRequirement' => [
                'requiresSector' => ! $device->sectorId,
                'singleZktecoPerSector' => $device->deviceType === 'zkteco',
                'message' => $device->sectorId
                    ? null
                    : 'A sector must be assigned before this device can be used for attendance approval.',
            ],
        ];
    }

    private function countDeviceRequests(?string $deviceType, string $identifier): int
    {
        if ($identifier === '') {
            return 0;
        }

        $isZkteco = strtolower((string) $deviceType) === 'zkteco';

        return NewAttendanceRequest::query()
            ->where(function ($query) use ($identifier, $isZkteco) {
                foreach (['deviceIdentifier', 'requestedInDeviceIdentifier', 'requestedOutDeviceIdentifier'] as $column) {
                    if ($isZkteco) {
                        $query->orWhere($column, $identifier)
                            ->orWhere($column, 'like', $identifier . ':%');
                    } else {
                        $query->orWhere($column, $identifier);
                    }
                }
            })
            ->count();
    }
}