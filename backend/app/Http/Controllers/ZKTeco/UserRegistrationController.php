<?php

namespace App\Http\Controllers\ZKTeco;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\NewAttendanceDevice;
use App\Models\Sector;
use App\Models\ZktecoDeviceCommand;
use App\Models\ZktecoDeviceUser;
use App\Models\ZktecoRawLog;
use App\Services\AttendanceDeviceRegistryService;
use App\Services\ZKTeco\DeviceCommandQueue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UserRegistrationController extends Controller
{
    public function __construct(
        private DeviceCommandQueue $commandQueue,
        private AttendanceDeviceRegistryService $deviceRegistryService
    ) {
    }

    /**
     * Show the registration page.
     */
    public function index()
    {
        return view('zkteco.register');
    }

    /**
     * Register a new user and queue sync commands.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sectorId' => ['required', 'integer', 'min:1'],
            'device_sn' => ['required', 'string', 'max:100'],
            'employeeId' => ['required', 'integer', 'min:1'],
            'privilege' => ['nullable', 'integer', 'min:0', 'max:14'],
            'card_no' => ['nullable', 'string', 'max:50'],
            'group_id' => ['nullable', 'integer', 'min:1', 'max:99'],
            'disabled' => ['nullable', 'boolean'],
            'device_password' => ['nullable', 'string', 'max:32'],
            'face_template' => ['nullable', 'string'],
            'fingerprint_template' => ['nullable', 'string'],
        ]);

        $employee = Employee::query()->findOrFail((int) $validated['employeeId']);
        $selectedDevice = $this->resolveApprovedZktecoDevice(
            trim((string) $validated['device_sn']),
            (int) $validated['sectorId']
        );
        $this->ensureEmployeeMatchesSector($employee, (int) $validated['sectorId']);
        $this->ensureEmployeeUsesSingleZktecoDevice($employee->id, $selectedDevice->deviceIdentifier);
        $this->ensureEmployeeIsNotAlreadyRegisteredOnDevice($employee->id, $selectedDevice->deviceIdentifier);

        $validated['pin'] = (int) $employee->id;
        $validated['employeeId'] = (int) $employee->id;
        $validated['name'] = trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? '')) ?: ('Employee #' . $employee->id);

        $user = $this->commandQueue->queueUserRegistration($validated);
        $user->load('employee:id,emp_id,first_name,last_name');

        return response()->json([
            'message' => 'User registration queued for device sync',
            'user' => [
                'id' => $user->id,
                'employeeId' => $user->employeeId,
                'device_sn' => $user->device_sn,
                'pin' => $user->pin,
                'name' => $user->name,
                'sectorId' => $selectedDevice->sectorId,
                'sectorName' => $selectedDevice->sector?->name,
                'deviceName' => $selectedDevice->deviceName ?: $selectedDevice->deviceIdentifier,
                'employee' => $user->employee ? [
                    'id' => $user->employee->id,
                    'emp_id' => $user->employee->emp_id,
                    'name' => trim(($user->employee->first_name ?? '') . ' ' . ($user->employee->last_name ?? '')),
                ] : null,
                'privilege' => $user->privilege,
                'card_no' => $user->card_no,
                'group_id' => $user->group_id,
                'disabled' => $user->disabled,
                'has_password' => ! empty($user->device_password),
                'has_face_template' => ! empty($user->face_template),
                'has_fingerprint_template' => ! empty($user->fingerprint_template),
            ],
        ], 201);
    }

    /**
     * Update an existing app-side device user and queue sync commands.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $user = ZktecoDeviceUser::find($id);
        if (! $user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        $validated = $request->validate([
            'sectorId' => ['required', 'integer', 'min:1'],
            'device_sn' => ['required', 'string', 'max:100'],
            'privilege' => ['nullable', 'integer', 'min:0', 'max:14'],
            'card_no' => ['nullable', 'string', 'max:50'],
            'group_id' => ['nullable', 'integer', 'min:1', 'max:99'],
            'disabled' => ['nullable', 'boolean'],
            'device_password' => ['nullable', 'string', 'max:32'],
            'face_template' => ['nullable', 'string'],
            'fingerprint_template' => ['nullable', 'string'],
        ]);

        $employee = Employee::query()->findOrFail((int) $user->employeeId);
        $selectedDevice = $this->resolveApprovedZktecoDevice(
            trim((string) $validated['device_sn']),
            (int) $validated['sectorId']
        );
        $this->ensureEmployeeMatchesSector($employee, (int) $validated['sectorId']);
        $this->ensureEmployeeUsesSingleZktecoDevice($employee->id, $selectedDevice->deviceIdentifier, $user->id);
        $this->ensureEmployeeIsNotAlreadyRegisteredOnDevice($employee->id, $selectedDevice->deviceIdentifier, $user->id);

        $payload = array_merge($validated, [
            'device_sn' => $selectedDevice->deviceIdentifier,
            'pin' => (int) $user->pin,
            'employeeId' => $user->employeeId,
            'name' => trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? '')) ?: ('Employee #' . $employee->id),
        ]);

        $updatedUser = $this->commandQueue->queueUserRegistration($payload);
        $updatedUser->load('employee:id,emp_id,first_name,last_name');

        return response()->json([
            'message' => 'User update queued for device sync',
            'user' => [
                'id' => $updatedUser->id,
                'employeeId' => $updatedUser->employeeId,
                'device_sn' => $updatedUser->device_sn,
                'pin' => $updatedUser->pin,
                'name' => $updatedUser->name,
                'sectorId' => $selectedDevice->sectorId,
                'sectorName' => $selectedDevice->sector?->name,
                'deviceName' => $selectedDevice->deviceName ?: $selectedDevice->deviceIdentifier,
                'employee' => $updatedUser->employee ? [
                    'id' => $updatedUser->employee->id,
                    'emp_id' => $updatedUser->employee->emp_id,
                    'name' => trim(($updatedUser->employee->first_name ?? '') . ' ' . ($updatedUser->employee->last_name ?? '')),
                ] : null,
                'privilege' => $updatedUser->privilege,
                'card_no' => $updatedUser->card_no,
                'group_id' => $updatedUser->group_id,
                'disabled' => $updatedUser->disabled,
                'has_password' => ! empty($updatedUser->device_password),
                'has_face_template' => ! empty($updatedUser->face_template),
                'has_fingerprint_template' => ! empty($updatedUser->fingerprint_template),
            ],
        ]);
    }

    /**
     * Queue deletion of a user on the device and remove locally once acked.
     */
    public function destroy(int $id): JsonResponse
    {
        $user = ZktecoDeviceUser::find($id);
        if (! $user) {
            return response()->json([
                'message' => 'User already absent in local cache. Sync from device to confirm current machine users.',
                'already_absent' => true,
            ]);
        }

        $deletedUser = [
            'id' => $user->id,
            'device_sn' => $user->device_sn,
            'pin' => $user->pin,
            'name' => $user->name,
        ];

        DB::transaction(function () use ($user) {
            $this->commandQueue->queueUserDeletion($user);
            $user->delete();
        });

        return response()->json([
            'message' => 'User removed from the local database and queued for device deletion. Automatic reconciliation will restore it if the device still reports the user.',
            'user' => $deletedUser,
        ]);
    }

    /**
     * Queue a full device user query to reconcile app-side users with machine users.
     */
    public function syncDeviceUsers(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'device_sn' => ['required', 'string', 'max:100'],
        ]);

        $deviceSn = trim((string) $validated['device_sn']);
        $this->commandQueue->queueUsersQuery($deviceSn);

        return response()->json([
            'message' => 'Device user query queued. User list will update after device response.',
            'device_sn' => $deviceSn,
        ]);
    }

    /**
     * List all registered device users with their sync status.
     */
    public function deviceUsersList(Request $request): JsonResponse
    {
        $perPage = min((int) ($request->query('per_page', 25)), 100);

        $users = ZktecoDeviceUser::with('employee:id,emp_id,first_name,last_name')
            ->orderBy('id', 'desc')
            ->paginate($perPage);

        $deviceRegistry = NewAttendanceDevice::query()
            ->with('sector:id,name')
            ->where('deviceType', 'zkteco')
            ->whereIn('deviceIdentifier', collect($users->items())->pluck('device_sn')->filter()->unique()->values())
            ->get()
            ->keyBy('deviceIdentifier');

        $items = collect($users->items())->map(function ($user) use ($deviceRegistry) {
            $commands = ZktecoDeviceCommand::where('device_sn', $user->device_sn)
                ->where('pin', $user->pin)
                ->get();

            $summary = $this->summarizeCommandsForSync($commands);
            $registryDevice = $deviceRegistry->get($user->device_sn);

            $syncStatus = 'pending';
            if ($summary['failed'] > 0) {
                $syncStatus = 'failed';
            } elseif ($summary['acked'] === $summary['total'] && $summary['total'] > 0) {
                $syncStatus = 'synced';
            } elseif ($summary['sent'] > 0 || $summary['acked'] > 0) {
                $syncStatus = 'syncing';
            }

            return [
                'id' => $user->id,
                'employeeId' => $user->employeeId,
                'device_sn' => $user->device_sn,
                'deviceName' => $registryDevice?->deviceName ?: $user->device_sn,
                'sectorId' => $registryDevice?->sectorId,
                'sectorName' => $registryDevice?->sector?->name,
                'pin' => $user->pin,
                'name' => $user->name,
                'employee' => $user->employee ? [
                    'id' => $user->employee->id,
                    'emp_id' => $user->employee->emp_id,
                    'name' => trim(($user->employee->first_name ?? '') . ' ' . ($user->employee->last_name ?? '')),
                ] : null,
                'privilege' => $user->privilege,
                'card_no' => $user->card_no,
                'group_id' => $user->group_id,
                'disabled' => $user->disabled,
                'has_password' => ! empty($user->device_password),
                'created_at' => $user->created_at->toDateTimeString(),
                'updated_at' => $user->updated_at?->toDateTimeString(),
                'sync_status' => $syncStatus,
                'command_summary' => $summary,
            ];
        });

        return response()->json([
            'users' => $items,
            'current_page' => $users->currentPage(),
            'last_page' => $users->lastPage(),
            'total' => $users->total(),
            'per_page' => $users->perPage(),
        ]);
    }

    /**
     * Get command status for a specific user registration.
     */
    public function commandStatus(string $device_sn, int $pin): JsonResponse
    {
        $commands = $this->commandQueue->getCommandsForUser($device_sn, $pin);
        $rawCommands = ZktecoDeviceCommand::where('device_sn', $device_sn)
            ->where('pin', $pin)
            ->get();
        $summary = $this->summarizeCommandsForSync($rawCommands);

        return response()->json([
            'device_sn' => $device_sn,
            'pin' => $pin,
            'commands' => $commands,
            'summary' => $summary,
        ]);
    }

    /**
     * Get list of known device serial numbers.
     */
    public function knownDevices(): JsonResponse
    {
        $devices = ZktecoRawLog::select('device_sn')
            ->whereNotNull('device_sn')
            ->where('device_sn', '!=', '')
            ->where('ip', '!=', '127.0.0.1')
            ->groupBy('device_sn')
            ->pluck('device_sn');

        return response()->json(['devices' => $devices]);
    }

    public function registrationOptions(): JsonResponse
    {
        $sectors = Sector::query()
            ->where('status', 'approved')
            ->orderBy('name')
            ->get(['id', 'name']);

        $devices = $this->deviceRegistryService->approvedZktecoDevices()
            ->map(function (NewAttendanceDevice $device) {
                $sectorName = trim((string) ($device->sector?->name ?? 'Unassigned sector'));

                return [
                    'id' => $device->id,
                    'deviceIdentifier' => $device->deviceIdentifier,
                    'deviceName' => $device->deviceName ?: $device->deviceIdentifier,
                    'sectorId' => $device->sectorId,
                    'sectorName' => $sectorName,
                    'label' => ($device->deviceName ?: $device->deviceIdentifier) . ' (' . $sectorName . ')',
                ];
            })
            ->values();

        return response()->json([
            'sectors' => $sectors->map(function (Sector $sector) use ($devices) {
                return [
                    'id' => $sector->id,
                    'name' => $sector->name,
                    'label' => $sector->name,
                    'deviceCount' => $devices->where('sectorId', $sector->id)->count(),
                ];
            })->values(),
            'devices' => $devices,
        ]);
    }

    public function employeeOptions(Request $request): JsonResponse
    {
        $term = trim((string) $request->query('q', ''));
        $sectorId = is_numeric($request->query('sectorId')) ? (int) $request->query('sectorId') : null;

        $employees = Employee::query()
            ->where('status', 'approved')
            ->when($sectorId, function ($query) use ($sectorId) {
                $query->whereHas('facilities', function ($facilityQuery) use ($sectorId) {
                    $facilityQuery->where('sectorId', $sectorId)
                        ->whereIn('status', ['approved', 'Approved']);
                });
            })
            ->when($term !== '', function ($query) use ($term) {
                $query->where(function ($nested) use ($term) {
                    $nested->where('emp_id', 'like', '%' . $term . '%')
                        ->orWhere('first_name', 'like', '%' . $term . '%')
                        ->orWhere('last_name', 'like', '%' . $term . '%');
                });
            })
            ->orderBy('first_name')
            ->limit(50)
            ->get(['id', 'emp_id', 'first_name', 'last_name']);

        $assignmentMap = ZktecoDeviceUser::query()
            ->whereIn('employeeId', $employees->pluck('id')->all())
            ->orderByDesc('updated_at')
            ->get(['employeeId', 'device_sn'])
            ->unique('employeeId')
            ->keyBy('employeeId');

        $deviceRegistry = NewAttendanceDevice::query()
            ->where('deviceType', 'zkteco')
            ->whereIn('deviceIdentifier', $assignmentMap->pluck('device_sn')->filter()->values())
            ->get(['deviceIdentifier', 'deviceName'])
            ->keyBy('deviceIdentifier');

        return response()->json([
            'employees' => $employees->map(function (Employee $employee) use ($assignmentMap, $deviceRegistry) {
                $name = trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? ''));

                $currentAssignment = $assignmentMap->get($employee->id);
                $currentDevice = $currentAssignment
                    ? $deviceRegistry->get($currentAssignment->device_sn)
                    : null;
                $currentDeviceName = $currentDevice?->deviceName ?: $currentAssignment?->device_sn;
                $label = $name . ' (' . $employee->emp_id . ')';
                if ($currentDeviceName) {
                    $label .= ' - Registered on ' . $currentDeviceName;
                }

                return [
                    'id' => (int) $employee->id,
                    'pin' => (int) $employee->id,
                    'emp_id' => $employee->emp_id,
                    'name' => $name,
                    'label' => $label,
                    'currentDeviceIdentifier' => $currentAssignment?->device_sn,
                    'currentDeviceName' => $currentDeviceName,
                ];
            })->values(),
        ]);
    }

    /**
     * Registration page stats.
     */
    public function registrationStats(): JsonResponse
    {
        $totalUsers = ZktecoDeviceUser::count();

        $commandStats = ZktecoDeviceCommand::selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
            SUM(CASE WHEN status = 'acked' THEN 1 ELSE 0 END) as acked,
            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
        ")->first();

        return response()->json([
            'total_users' => $totalUsers,
            'total_commands' => (int) $commandStats->total,
            'pending_commands' => (int) $commandStats->pending,
            'sent_commands' => (int) $commandStats->sent,
            'acked_commands' => (int) $commandStats->acked,
            'failed_commands' => (int) $commandStats->failed,
            'commands' => [
                'total' => (int) $commandStats->total,
                'pending' => (int) $commandStats->pending,
                'sent' => (int) $commandStats->sent,
                'acked' => (int) $commandStats->acked,
                'failed' => (int) $commandStats->failed,
            ],
        ]);
    }

    /**
     * Build an effective per-user sync summary by collapsing channel duplicates.
     *
     * A single logical command may be queued for both getrequest and service_control.
     * For UI sync flow we treat the command as complete when any channel is acked.
     */
    private function summarizeCommandsForSync(Collection $commands): array
    {
        $summary = [
            'total' => 0,
            'pending' => 0,
            'sent' => 0,
            'acked' => 0,
            'failed' => 0,
        ];

        if ($commands->isEmpty()) {
            return $summary;
        }

        $logicalGroups = $commands
            ->sortByDesc('id')
            ->groupBy(function ($command) {
                return $this->logicalCommandKey((string) $command->command_template);
            })
            ->map(fn ($group) => $group->first());

        foreach ($logicalGroups as $command) {
            $logicalKey = $this->logicalCommandKey((string) $command->command_template);
            if (! in_array($logicalKey, ['user_sync', 'face_push', 'fingerprint_push'], true)) {
                continue;
            }

            $summary['total']++;

            $status = (string) $command->status;

            if ($status === 'acked') {
                $summary['acked']++;
                continue;
            }

            if ($status === 'sent') {
                $summary['sent']++;
                continue;
            }

            if ($status === 'pending') {
                $summary['pending']++;
                continue;
            }

            if ($status === 'failed') {
                $summary['failed']++;
            }
        }

        return $summary;
    }

    private function logicalCommandKey(string $template): string
    {
        $body = preg_replace('/^C:\{CMDID\}:/', '', $template);

        if (str_contains($body, 'DATA UPDATE user')) {
            return 'user_sync';
        }
        if (str_contains($body, 'DATA UPDATE biophoto')) {
            return 'face_push';
        }
        if (str_contains($body, 'DATA UPDATE biodata')) {
            return 'fingerprint_push';
        }
        if (
            str_contains($body, 'DATA DELETE tablename=user')
            || str_contains($body, 'DATA DELETE user')
            || str_contains($body, 'DELETE USER')
            || str_contains($body, 'DeleteUser')
        ) {
            return 'user_delete';
        }
        if (str_contains($body, 'DATA QUERY tablename=user')) {
            return 'user_query';
        }

        return trim((string) $body);
    }

    private function resolveApprovedZktecoDevice(string $deviceSn, int $sectorId): NewAttendanceDevice
    {
        $device = NewAttendanceDevice::query()
            ->with('sector:id,name')
            ->where('deviceType', 'zkteco')
            ->where('deviceIdentifier', $deviceSn)
            ->where('status', 'approved')
            ->where('active', true)
            ->whereNull('ignoredAt')
            ->first();

        if (! $device) {
            throw ValidationException::withMessages([
                'device_sn' => ['Select an approved ZKTeco device before registering users.'],
            ]);
        }

        if ((int) $device->sectorId !== $sectorId) {
            throw ValidationException::withMessages([
                'device_sn' => ['The selected device does not belong to the selected sector.'],
            ]);
        }

        return $device;
    }

    private function ensureEmployeeMatchesSector(Employee $employee, int $sectorId): void
    {
        $facility = $employee->facilities()
            ->whereIn('status', ['approved', 'Approved'])
            ->latest('id')
            ->first();

        if ($facility && (int) $facility->sectorId === $sectorId) {
            return;
        }

        throw ValidationException::withMessages([
            'employeeId' => ['The selected employee does not belong to the chosen sector.'],
        ]);
    }

    private function ensureEmployeeUsesSingleZktecoDevice(int $employeeId, string $deviceSn, ?int $currentRecordId = null): void
    {
        $existing = ZktecoDeviceUser::query()
            ->where('employeeId', $employeeId)
            ->when($currentRecordId, fn ($query) => $query->where('id', '!=', $currentRecordId))
            ->where('device_sn', '!=', $deviceSn)
            ->latest('id')
            ->first();

        if (! $existing) {
            return;
        }

        throw ValidationException::withMessages([
            'employeeId' => ['This employee is already registered on another ZKTeco device. Delete the existing registration before assigning a new device.'],
        ]);
    }

    private function ensureEmployeeIsNotAlreadyRegisteredOnDevice(int $employeeId, string $deviceSn, ?int $currentRecordId = null): void
    {
        $existing = ZktecoDeviceUser::query()
            ->where('employeeId', $employeeId)
            ->where('device_sn', $deviceSn)
            ->when($currentRecordId, fn ($query) => $query->where('id', '!=', $currentRecordId))
            ->latest('id')
            ->first();

        if (! $existing) {
            return;
        }

        throw ValidationException::withMessages([
            'employeeId' => ['This employee is already registered on the selected ZKTeco device. Use Edit from the device user list if you need to sync updated details again.'],
        ]);
    }

}
