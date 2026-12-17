<?php

namespace App\Services;

use App\Models\AttendanceSupervisorAssignment;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\FaceRegistrationAndroid;
use App\Models\NewAttendanceLog;
use App\Models\NewAttendanceRequest;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AttendanceRequestWorkflowService
{
    public function __construct(
        private ShiftWindowService $shiftWindow,
        private InternetTimeService $internetTime
    ) {
    }

    public function baseQuery(): Builder
    {
        return NewAttendanceRequest::query()->with([
            'employee:id,emp_id,first_name,last_name,status',
            'employee.facility:id,employeeId,sectorId,designationId,departmentId',
            'employee.facility.sector:id,name',
            'employee.facility.designation:id,name',
            'employee.facility.department:id,name',
            'sector:id,name',
            'creator:id,name,employeeId',
            'approver:id,name,employeeId',
            'supervisorEmployee:id,emp_id,first_name,last_name,status',
            'supervisorApprovedByUser:id,name,employeeId',
            'hrApprovedByUser:id,name,employeeId',
        ]);
    }

    public function submitOrUpdate(array $payload): NewAttendanceRequest
    {
        $employeeId = (int) ($payload['employeeId'] ?? 0);
        $direction = strtolower((string) ($payload['direction'] ?? 'in'));
        $requestType = (string) ($payload['requestType'] ?? 'self_punch');
        $deviceType = (string) ($payload['deviceType'] ?? 'android');
        $deviceIdentifier = $payload['deviceIdentifier'] ?? null;
        $mergeStrategy = (string) ($payload['mergeStrategy'] ?? 'replace');
        $biometricMethod = $this->normalizeBiometricMethod($payload['biometricMethod'] ?? null);

        if (! empty($payload['eventTime'])) {
            $eventTime = Carbon::parse($payload['eventTime']);
        } else {
            $eventTime = $direction === 'out'
                ? Carbon::parse($payload['requestedOutTime'] ?? now()->toDateTimeString())
                : Carbon::parse($payload['requestedInTime'] ?? now()->toDateTimeString());
        }

        // The civil attendance day belongs to the punch instant, never to a date
        // the client posts alongside it. `attDate` is also the key of the daily
        // upsert, so trusting it let a stale client file a punch on any day it
        // liked. The shipped app derives its attDate from this same instant, so
        // for real clients this is a no-op.
        //
        // Known limitation: a night shift that checks out after midnight lands
        // its check-out on the new day (both in the app and here). Fixing that
        // needs shift-aware day attribution, not client trust — see
        // ShiftWindowService::NIGHT_SHIFT_ROLLBACK_HOURS for the existing anchor.
        $attDate = $eventTime->copy()->setTimezone(config('app.timezone'))->toDateString();

        return DB::transaction(function () use (
            $payload,
            $employeeId,
            $direction,
            $requestType,
            $deviceType,
            $deviceIdentifier,
            $mergeStrategy,
            $biometricMethod,
            $eventTime,
            $attDate
        ) {
            $request = NewAttendanceRequest::query()
                ->where('employeeId', $employeeId)
                ->where('attDate', $attDate)
                ->where('requestType', $requestType)
                ->first();

            $facility = $this->resolveFacility($employeeId);
            $supervisorEmployeeId = $this->resolveSupervisorEmployeeId($employeeId);
            $actor = $payload['actor'] ?? null;

            if (! $request) {
                $request = new NewAttendanceRequest();
                $request->employeeId = $employeeId;
                $request->attDate = $attDate;
                $request->requestType = $requestType;
                $request->crBy = $actor?->id;
            }

            $this->hydrateLegacyDirectionalDeviceSources($request);

            // An already-decided day is evidence, not a scratchpad. A late
            // re-punch must not silently replace a punch HR already approved,
            // because that would rewrite history without a correction trail.
            // Only an explicit correction (a reason, or a manual/correction
            // request type) may touch a decided row.
            $punchTimesLocked = $request->exists
                && $this->hasDecision($request)
                && empty($payload['reason'])
                && ! in_array($requestType, ['manual_attendance', 'punch_correction'], true);

            $request->companyId = $facility?->companyId ?? $request->companyId;
            $request->sectorId = $facility?->sectorId ?? $request->sectorId;
            $request->shiftId = $facility?->shiftId ?? $request->shiftId;
            $this->applyPunchLocation($request, $payload, $direction);
            if (array_key_exists('reason', $payload)) {
                $request->reason = $payload['reason'];
            }
            $request->deviceType = $deviceType;
            $request->deviceIdentifier = $deviceIdentifier;
            $request->supervisorEmployeeId = $supervisorEmployeeId;

            // Shift-window verdict and punch provenance. Both are sticky: a
            // later punch merged into the same daily row must never erase the
            // fact that an earlier one landed outside the window.
            if (array_key_exists('lateMinutes', $payload)) {
                $request->lateMinutes = max(
                    (int) ($request->lateMinutes ?? 0),
                    max(0, (int) $payload['lateMinutes'])
                );
            }

            if (array_key_exists('outsideWindow', $payload)) {
                $request->outsideWindow = (bool) ($request->outsideWindow ?? false)
                    || (bool) $payload['outsideWindow'];
            }

            if (array_key_exists('timeSource', $payload)) {
                $request->timeSource = $payload['timeSource'] ?: $request->timeSource;
            }

            if (array_key_exists('gpsAccuracyMeters', $payload) && $payload['gpsAccuracyMeters'] !== null) {
                $request->gpsAccuracyMeters = $payload['gpsAccuracyMeters'];
            }

            if (array_key_exists('integrityFlags', $payload) && is_array($payload['integrityFlags'])) {
                $request->integrityFlags = array_merge($request->integrityFlags ?? [], $payload['integrityFlags']);
            }

            if ($mergeStrategy === 'zkteco_daily_span') {
                $request->requestedInDeviceType = $deviceType;
                $request->requestedInDeviceIdentifier = $deviceIdentifier;
                $request->requestedOutDeviceType = $deviceType;
                $request->requestedOutDeviceIdentifier = $deviceIdentifier;
                if (filled($biometricMethod)) {
                    $request->requestedInBiometricMethod = $biometricMethod;
                    $request->requestedOutBiometricMethod = $biometricMethod;
                }
                $request->requestedInTime = $this->mergeRequestedTime(
                    current: $request->requestedInTime,
                    incoming: $eventTime,
                    direction: 'in',
                    mergeStrategy: 'device'
                );
                $request->requestedOutTime = $this->mergeRequestedTime(
                    current: $request->requestedOutTime,
                    incoming: $eventTime,
                    direction: 'out',
                    mergeStrategy: 'device'
                );
            } else {
                if ($direction === 'in') {
                    $request->requestedInDeviceType = $deviceType;
                    $request->requestedInDeviceIdentifier = $deviceIdentifier;
                    $request->requestedInBiometricMethod = $biometricMethod;
                    if (! $punchTimesLocked || ! $request->requestedInTime) {
                        $request->requestedInTime = $this->mergeRequestedTime(
                            current: $request->requestedInTime,
                            incoming: $eventTime,
                            direction: 'in',
                            mergeStrategy: $mergeStrategy
                        );
                    }
                } else {
                    $request->requestedOutDeviceType = $deviceType;
                    $request->requestedOutDeviceIdentifier = $deviceIdentifier;
                    $request->requestedOutBiometricMethod = $biometricMethod;
                    if (! $punchTimesLocked || ! $request->requestedOutTime) {
                        $request->requestedOutTime = $this->mergeRequestedTime(
                            current: $request->requestedOutTime,
                            incoming: $eventTime,
                            direction: 'out',
                            mergeStrategy: $mergeStrategy
                        );
                    }
                }
            }

            $this->normalizeDirectionalChronology($request, $direction);

            [$request->deviceType, $request->deviceIdentifier] = $this->summarizeDeviceSource($request);

            // A locked punch keeps its decision; everything else re-opens for
            // the normal supervisor/HR workflow.
            if (! $punchTimesLocked) {
                $request->status = 'pending';
                $request->appBy = null;
                $request->approved_at = null;
                $request->hrStatus = 'pending';
                $request->hrApprovedBy = null;
                $request->hrActionAt = null;
                $request->hrRemarks = null;

                if ($supervisorEmployeeId && $supervisorEmployeeId !== $employeeId) {
                    $request->supervisorStatus = 'pending';
                    $request->supervisorApprovedBy = null;
                    $request->supervisorActionAt = null;
                    $request->supervisorRemarks = null;
                } else {
                    $request->supervisorStatus = 'skipped';
                    $request->supervisorApprovedBy = null;
                    $request->supervisorActionAt = null;
                    $request->supervisorRemarks = null;
                }
            }

            $request->save();

            return $request->fresh([
                'employee',
                'creator',
                'approver',
                'supervisorEmployee',
                'supervisorApprovedByUser',
                'hrApprovedByUser',
            ]);
        });
    }

    public function submitDeviceRtlog(string $deviceSn, string $body): int
    {
        $lines = preg_split('/\r?\n/', trim($body));
        $processed = 0;

        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '') {
                continue;
            }

            $fields = $this->parseDeviceEventFields($line);
            $event = $this->normalizeAttendanceEvent($fields);
            if (! $event) {
                continue;
            }

            $employeeId = $this->resolveEmployeeIdFromZktecoPin($event['pin']);
            if (! $employeeId) {
                continue;
            }

            $direction = $event['in_out_status'] === 1 ? 'out' : 'in';
            $eventTime = Carbon::parse($event['time']);

            // A terminal punch is evidence, not a request: it is recorded even
            // when the shift window says it is late. The window is evaluated
            // against internet time because the terminal's own clock is what we
            // are trying to check, and the verdict is stored, never enforced.
            $window = $this->shiftWindow->evaluate($employeeId, $direction, $this->internetTime->now());
            $lateMinutes = in_array($window['state'], ['late', 'after'], true) ? (int) $window['late_minutes'] : 0;

            $this->submitOrUpdate([
                'employeeId' => $employeeId,
                'direction' => $direction,
                'requestType' => 'self_punch',
                'attDate' => $eventTime->toDateString(),
                'eventTime' => $eventTime->toDateTimeString(),
                'requestedInTime' => $eventTime->toDateTimeString(),
                'requestedOutTime' => $eventTime->toDateTimeString(),
                'deviceType' => 'zkteco',
                'deviceIdentifier' => trim($deviceSn . ':' . $event['pin'], ':'),
                'address' => $deviceSn,
                'mergeStrategy' => 'zkteco_daily_span',
                'timeSource' => 'terminal',
                'lateMinutes' => $lateMinutes,
                'outsideWindow' => $lateMinutes > 0,
                'integrityFlags' => ['shift_state' => $window['state']],
            ]);

            $processed++;
        }

        return $processed;
    }

    public function applySupervisorDecision(NewAttendanceRequest $request, User $actor, string $decision, ?string $remarks = null): NewAttendanceRequest
    {
        $decision = strtolower($decision);

        return DB::transaction(function () use ($request, $actor, $decision, $remarks) {
            $request->refresh();

            $request->supervisorApprovedBy = $actor->id;
            $request->supervisorActionAt = now();
            $request->supervisorRemarks = $remarks;
            $request->supervisorStatus = $decision;

            if ($decision === 'approved') {
                $request->status = 'pending';
                $request->hrStatus = 'pending';
            } else {
                $request->status = 'rejected';
            }

            $request->save();

            return $request->fresh([
                'employee',
                'creator',
                'approver',
                'supervisorEmployee',
                'supervisorApprovedByUser',
                'hrApprovedByUser',
            ]);
        });
    }

    public function applyHrDecision(NewAttendanceRequest $request, User $actor, string $decision, ?string $remarks = null): NewAttendanceRequest
    {
        $decision = strtolower($decision);

        return DB::transaction(function () use ($request, $actor, $decision, $remarks) {
            $request->refresh();

            $request->hrStatus = $decision;
            $request->hrApprovedBy = $actor->id;
            $request->hrActionAt = now();
            $request->hrRemarks = $remarks;
            $request->appBy = $actor->id;

            if ($decision === 'approved') {
                $request->status = 'approved';
                $request->approved_at = now();
                $this->publishApprovedLogs($request);
            } else {
                $request->status = 'rejected';
                $request->approved_at = null;
            }

            $request->save();

            return $request->fresh([
                'employee',
                'creator',
                'approver',
                'supervisorEmployee',
                'supervisorApprovedByUser',
                'hrApprovedByUser',
            ]);
        });
    }

    public function visibleEmployeeIdsFor(User $user): Collection
    {
        $employeeIds = collect();
        if (is_numeric($user->employeeId)) {
            $employeeIds->push((int) $user->employeeId);
        }

        $leaderEmployeeId = is_numeric($user->employeeId) ? (int) $user->employeeId : null;
        if ($leaderEmployeeId) {
            $subordinateIds = AttendanceSupervisorAssignment::query()
                ->active()
                ->where('leaderEmployeeId', $leaderEmployeeId)
                ->pluck('subordinateEmployeeId');
            $employeeIds = $employeeIds->merge($subordinateIds);
        }

        return $employeeIds->filter()->unique()->values();
    }

    public function suggestZktecoPinForEmployee(int $employeeId): ?string
    {
        $employee = Employee::query()
            ->select(['id'])
            ->find($employeeId);

        if (! $employee) {
            return null;
        }

        return (string) $employee->id;
    }

    public function isHrApprover(User $user): bool
    {
        if ((int) ($user->isSuperAdmin ?? 0) === 1 || (int) ($user->isAdmin ?? 0) === 1) {
            return true;
        }

        $roles = collect($user->roles2 ?? [])
            ->map(function ($role) {
                return strtolower(trim((string) ($role->name ?? '')));
            })
            ->filter()
            ->unique();

        $permissions = collect($user->roles2 ?? [])
            ->flatMap(function ($role) {
                return collect($role->permissions ?? [])->pluck('name');
            })
            ->map(function ($permission) {
                return strtolower(trim((string) $permission));
            })
            ->unique();

        if ($permissions->contains(function (string $permission) {
            return str_contains($permission, 'attendance')
                && (str_contains($permission, 'approve') || str_contains($permission, 'approved'));
        })) {
            return true;
        }

        return $roles->contains(function (string $roleName) {
            return preg_match('/(^|\b)(hr|human\s*resources?)(\b|$)/i', $roleName) === 1;
        });
    }

    public function workflowStageLabel(NewAttendanceRequest $request): string
    {
        $status = strtolower((string) $request->status);
        $supervisorStatus = strtolower((string) ($request->supervisorStatus ?? ''));
        $hrStatus = strtolower((string) ($request->hrStatus ?? ''));

        if ($status === 'approved') {
            return 'Approved';
        }

        if ($status === 'rejected') {
            if ($supervisorStatus === 'rejected') {
                return 'Rejected by Team Leader';
            }

            if ($hrStatus === 'rejected') {
                return 'Rejected by HR';
            }

            return 'Rejected';
        }

        if ($supervisorStatus === 'pending') {
            return 'Pending Team Leader';
        }

        if (in_array($supervisorStatus, ['approved', 'skipped'], true) && $hrStatus === 'pending') {
            return 'Pending HR';
        }

        return 'Requested';
    }

    private function publishApprovedLogs(NewAttendanceRequest $request): void
    {
        if ($request->requestedInTime) {
            $inLog = NewAttendanceLog::query()->updateOrCreate(
                [
                    'employeeId' => $request->employeeId,
                    'logTime' => $request->requestedInTime,
                    'deviceId' => $request->requestedInDeviceIdentifier ?: $request->requestedInDeviceType ?: $request->deviceIdentifier ?: $request->deviceType,
                    'source' => $request->requestedInDeviceType === 'zkteco' ? 'biometric' : 'self',
                ],
                []
            );
            $request->attendanceLogInId = $inLog->id;
        }

        if ($request->requestedOutTime) {
            $outLog = NewAttendanceLog::query()->updateOrCreate(
                [
                    'employeeId' => $request->employeeId,
                    'logTime' => $request->requestedOutTime,
                    'deviceId' => $request->requestedOutDeviceIdentifier ?: $request->requestedOutDeviceType ?: $request->deviceIdentifier ?: $request->deviceType,
                    'source' => $request->requestedOutDeviceType === 'zkteco' ? 'biometric' : 'self',
                ],
                []
            );
            $request->attendanceLogOutId = $outLog->id;
        }
    }

    /**
     * The employee's active placement, which is what decides their shift.
     *
     * Kept as a thin delegate so there is exactly one facility query: the shift
     * window service owns it, and the punch and the guard can never disagree
     * about which shift an employee is on.
     */
    public function resolveFacility(int $employeeId): ?EmployeeFacility
    {
        return $this->shiftWindow->resolveFacility($employeeId);
    }

    private function resolveSupervisorEmployeeId(int $employeeId): ?int
    {
        $assignment = AttendanceSupervisorAssignment::query()
            ->active()
            ->where('subordinateEmployeeId', $employeeId)
            ->latest('id')
            ->first();

        return $assignment ? (int) $assignment->leaderEmployeeId : null;
    }

    private function resolveEmployeeIdFromZktecoPin(string $pin): ?int
    {
        $normalizedPin = $this->normalizePin($pin);
        $candidatePins = collect([$pin, $normalizedPin])
            ->filter(fn ($value) => $value !== '')
            ->unique()
            ->values()
            ->all();

        $registration = FaceRegistrationAndroid::query()
            ->activePrimary()
            ->whereIn('zktecoPin', $candidatePins)
            ->latest('id')
            ->first();

        if ($registration) {
            $this->backfillFaceRegistrationPin((int) $registration->employeeId, (string) $registration->employeeId);
            return (int) $registration->employeeId;
        }

        $employee = Employee::query()
            ->select(['id', 'emp_id'])
            ->where(function (Builder $query) use ($candidatePins, $normalizedPin) {
                $query->whereIn('emp_id', array_merge($candidatePins, ["emp-{$normalizedPin}", "EMP-{$normalizedPin}"]));

                if (is_numeric($normalizedPin)) {
                    $query->orWhere('id', (int) $normalizedPin);
                }
            })
            ->orderBy('id')
            ->first();

        if (! $employee) {
            return null;
        }

        $this->backfillFaceRegistrationPin((int) $employee->id, (string) $employee->id);

        return (int) $employee->id;
    }

    private function backfillFaceRegistrationPin(int $employeeId, string $pin): void
    {
        if ($pin === '') {
            return;
        }

        FaceRegistrationAndroid::query()
            ->activePrimary()
            ->where('employeeId', $employeeId)
            ->where(function (Builder $query) {
                $query->whereNull('zktecoPin')
                    ->orWhere('zktecoPin', '');
            })
            ->latest('id')
            ->limit(1)
            ->update([
                'zktecoPin' => $pin,
                'updated_at' => now(),
            ]);
    }

    private function normalizePin(?string $pin): string
    {
        $value = trim((string) $pin);
        if ($value === '') {
            return '';
        }

        if (! ctype_digit($value)) {
            return $value;
        }

        $normalized = ltrim($value, '0');

        return $normalized === '' ? '0' : $normalized;
    }

    private function mergeRequestedTime($current, Carbon $incoming, string $direction, string $mergeStrategy)
    {
        if ($mergeStrategy !== 'device' || ! $current) {
            return $incoming;
        }

        $currentTime = $current instanceof Carbon ? $current : Carbon::parse($current);

        if ($direction === 'in') {
            return $incoming->lt($currentTime) ? $incoming : $currentTime;
        }

        return $incoming->gt($currentTime) ? $incoming : $currentTime;
    }

    /**
     * True when a supervisor or HR already acted on the daily row, so its
     * punch times are history rather than a pending draft.
     */
    private function hasDecision(NewAttendanceRequest $request): bool
    {
        foreach (['status', 'hrStatus', 'supervisorStatus'] as $column) {
            $value = strtolower(trim((string) ($request->{$column} ?? '')));

            if ($value !== '' && ! in_array($value, ['pending', 'skipped'], true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Store the punch fix against its own direction.
     *
     * A daily row holds both punches, so a single lat/lng pair made the second
     * punch of the day overwrite the first: check-in and check-out then showed
     * the same place. The legacy `lat/lng/address` columns keep meaning "the
     * check-in fix" so every existing reader and older row still works.
     *
     * @param  array<string, mixed>  $payload
     */
    private function applyPunchLocation(NewAttendanceRequest $request, array $payload, string $direction): void
    {
        $lat = array_key_exists('lat', $payload) ? $payload['lat'] : null;
        $lng = array_key_exists('lng', $payload) ? $payload['lng'] : null;
        $address = array_key_exists('address', $payload) ? $payload['address'] : null;

        if ($lat === null && $lng === null && $address === null) {
            return;
        }

        if ($direction === 'out') {
            $request->requestedOutLat = $lat ?? $request->requestedOutLat;
            $request->requestedOutLng = $lng ?? $request->requestedOutLng;
            $request->requestedOutAddress = $address ?? $request->requestedOutAddress;

            // The check-out fix never touches the legacy pair; that pair belongs
            // to the check-in. A day that only has an out punch still needs a
            // location somewhere, so it is used as a last resort.
            if ($request->requestedInLat === null && $request->requestedInLng === null) {
                $request->lat = $request->lat ?? $lat;
                $request->lng = $request->lng ?? $lng;
                $request->address = $request->address ?? $address;
            }

            return;
        }

        $request->requestedInLat = $lat ?? $request->requestedInLat;
        $request->requestedInLng = $lng ?? $request->requestedInLng;
        $request->requestedInAddress = $address ?? $request->requestedInAddress;

        // First punch of the day, so the shared pair keeps tracking the check-in.
        $request->lat = $lat ?? $request->lat;
        $request->lng = $lng ?? $request->lng;
        $request->address = $address ?? $request->address;
    }

    private function normalizeDirectionalChronology(NewAttendanceRequest $request, string $direction): void
    {
        if (! $request->requestedInTime || ! $request->requestedOutTime) {
            return;
        }

        $inTime = $request->requestedInTime instanceof Carbon
            ? $request->requestedInTime
            : Carbon::parse($request->requestedInTime);
        $outTime = $request->requestedOutTime instanceof Carbon
            ? $request->requestedOutTime
            : Carbon::parse($request->requestedOutTime);

        if (! $outTime->lt($inTime)) {
            return;
        }

        if ($direction === 'in') {
            $request->requestedOutTime = null;
            $request->requestedOutDeviceType = null;
            $request->requestedOutDeviceIdentifier = null;
            $request->requestedOutBiometricMethod = null;
            return;
        }

        $request->requestedOutTime = null;
        $request->requestedOutDeviceType = null;
        $request->requestedOutDeviceIdentifier = null;
        $request->requestedOutBiometricMethod = null;
    }

    private function normalizeBiometricMethod($value): ?string
    {
        $method = strtolower(trim((string) $value));

        return in_array($method, ['face', 'fingerprint'], true) ? $method : null;
    }

    private function summarizeDeviceSource(NewAttendanceRequest $request): array
    {
        $sources = collect([
            $request->requestedInDeviceType,
            $request->requestedOutDeviceType,
        ])->filter(fn ($value) => filled($value))->unique()->values();

        $identifiers = collect([
            $request->requestedInDeviceIdentifier,
            $request->requestedOutDeviceIdentifier,
        ])->filter(fn ($value) => filled($value))->unique()->values();

        $deviceType = $sources->count() > 1
            ? 'mixed'
            : ($sources->first() ?? $request->deviceType ?? 'android');

        $deviceIdentifier = $identifiers->count() > 1
            ? 'multiple'
            : ($identifiers->first() ?? $request->deviceIdentifier);

        return [$deviceType, $deviceIdentifier];
    }

    private function hydrateLegacyDirectionalDeviceSources(NewAttendanceRequest $request): void
    {
        $legacyDeviceType = $request->deviceType;
        $legacyDeviceIdentifier = $request->deviceIdentifier;

        if ($request->requestedInTime && ! filled($request->requestedInDeviceType) && filled($legacyDeviceType)) {
            $request->requestedInDeviceType = $legacyDeviceType;
            $request->requestedInDeviceIdentifier = $request->requestedInDeviceIdentifier ?: $legacyDeviceIdentifier;
        }

        if ($request->requestedOutTime && ! filled($request->requestedOutDeviceType) && filled($legacyDeviceType)) {
            $request->requestedOutDeviceType = $legacyDeviceType;
            $request->requestedOutDeviceIdentifier = $request->requestedOutDeviceIdentifier ?: $legacyDeviceIdentifier;
        }
    }

    private function parseTabFields(string $body): array
    {
        $parts = preg_split('/\t+/', trim($body));
        $fields = [];

        foreach ($parts as $part) {
            $part = trim($part);
            if (str_contains($part, '=')) {
                [$key, $value] = explode('=', $part, 2);
                $fields[strtolower(trim($key))] = trim($value);
            }
        }

        return $fields;
    }

    private function parseDeviceEventFields(string $line): array
    {
        $normalizedLine = preg_replace('/^transaction\s+/i', '', trim($line));
        $fields = $this->parseTabFields($normalizedLine);

        if (isset($fields['time'])) {
            return $fields;
        }

        if (! isset($fields['time_second'])) {
            return $fields;
        }

        $timeSecond = trim((string) $fields['time_second']);
        if ($timeSecond === '' || ! is_numeric($timeSecond)) {
            return $fields;
        }

        $eventTime = Carbon::create(1999, 7, 7, 0, 0, 0)->addSeconds((int) $timeSecond);

        return array_merge($fields, [
            'time' => $eventTime->format('Y-m-d H:i:s'),
            'event' => $fields['event'] ?? $fields['eventtype'] ?? null,
            'verifytype' => $fields['verifytype'] ?? $fields['verified'] ?? null,
            'inoutstatus' => $fields['inoutstatus'] ?? $fields['inoutstate'] ?? null,
            'eventaddr' => $fields['eventaddr'] ?? $fields['doorid'] ?? null,
            'index' => $fields['index'] ?? null,
        ]);
    }

    private function normalizeAttendanceEvent(array $fields): ?array
    {
        $pin = trim((string) ($fields['pin'] ?? ''));
        $rawTime = $fields['time'] ?? null;

        if ($pin === '' || $pin === '0' || $rawTime === null) {
            return null;
        }

        $eventCode = isset($fields['event']) && is_numeric((string) $fields['event'])
            ? (int) $fields['event']
            : 0;
        $verifyType = isset($fields['verifytype']) && is_numeric((string) $fields['verifytype'])
            ? (int) $fields['verifytype']
            : 0;
        $inOutStatus = isset($fields['inoutstatus']) && is_numeric((string) $fields['inoutstatus'])
            ? (int) $fields['inoutstatus']
            : 2;
        $eventCategory = $this->eventCategory($eventCode);

        if (! $this->isAttendanceEligibleAccessEvent($eventCode, $verifyType, $eventCategory)) {
            return null;
        }

        return [
            'pin' => $pin,
            'time' => (string) $rawTime,
            'event_code' => $eventCode,
            'event_label' => $this->eventLabel($eventCode),
            'event_category' => $eventCategory,
            'verify_type' => $verifyType,
            'verify_label' => $this->verifyLabel($verifyType),
            'in_out_status' => $inOutStatus,
            'in_out_label' => $this->inOutLabel($inOutStatus),
        ];
    }

    private function isAttendanceEligibleAccessEvent(int $eventCode, int $verifyType, string $eventCategory): bool
    {
        if ($eventCategory !== 'access') {
            return false;
        }

        if (! in_array($verifyType, [0, 1, 2, 15], true)) {
            return false;
        }

        return ! in_array($eventCode, [6, 7, 8, 9, 10, 11, 20, 21, 27, 30, 31, 34], true);
    }

    private function eventLabel(int $code): string
    {
        return match ($code) {
            0 => 'Normal Punch Open',
            1 => 'Punch During Normal Open Period',
            2 => 'First Card Normal Open',
            3 => 'Multi-Card Open',
            4 => 'Emergency Password Open',
            5 => 'Door Open During Normal Open Period',
            8 => 'Remote Open',
            9 => 'Remote Close',
            23 => 'Press Fingerprint Open',
            26 => 'Card + Fingerprint Open',
            50 => 'Threat Alarm',
            51 => 'Entry Keypad Tamper Alarm',
            52 => 'Host Unit Tamper Alarm',
            53 => 'Verify Failed Alarm',
            54 => 'Forced Lock Alarm',
            55 => 'Anti-Passback Alarm',
            100 => 'Door Open',
            101 => 'Door Close',
            102 => 'Door Close (Timeout)',
            103 => 'Door Forced Open',
            104 => 'Door Held Too Long',
            200 => 'Normal Open Time Start',
            201 => 'Normal Open Time End',
            206 => 'Door Opened Correctly',
            220 => 'Auxiliary Output Open',
            221 => 'Auxiliary Output Close',
            default => "Unknown ({$code})",
        };
    }

    private function eventCategory(int $code): string
    {
        if ($code >= 0 && $code <= 49) {
            return 'access';
        }

        if ($code >= 50 && $code <= 99) {
            return 'alarm';
        }

        if ($code >= 100 && $code <= 199) {
            return 'door';
        }

        if ($code >= 200 && $code <= 255) {
            return 'system';
        }

        return 'other';
    }

    private function verifyLabel(int $type): string
    {
        return match ($type) {
            0 => 'Password',
            1 => 'Fingerprint',
            2 => 'Card',
            15 => 'Face',
            200 => 'System',
            default => 'Other',
        };
    }

    private function inOutLabel(int $status): string
    {
        return match ($status) {
            0 => 'entry',
            1 => 'exit',
            default => 'n/a',
        };
    }
}