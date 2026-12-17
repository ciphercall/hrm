<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\BiometricProofInvalidException;
use App\Http\Controllers\Controller;
use App\Jobs\MirrorMobilePunchToZkteco;
use App\Models\FaceRegistrationAndroid;
use App\Models\MobileBiometricCredential;
use App\Models\MobileBiometricPunchAuthorization;
use App\Models\NewAttendanceRequest;
use App\Models\User;
use App\Services\AttendanceDeviceRegistryService;
use App\Services\AttendanceRequestWorkflowService;
use App\Services\BiometricProofService;
use App\Services\InternetTimeService;
use App\Services\MobileIntegrityService;
use App\Services\ShiftWindowService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class MobileAttendanceController extends Controller
{
    /**
     * A location backfill may correct a sloppy first fix, but it may not move a
     * punch to a different place: one kilometre is already generous for a GPS
     * fix that landed after the punch.
     */
    private const MAX_LOCATION_CORRECTION_METERS = 1000.0;

    public function __construct(
        private AttendanceRequestWorkflowService $workflowService,
        private AttendanceDeviceRegistryService $deviceRegistryService,
        private BiometricProofService $proofService,
        private ShiftWindowService $shiftWindowService,
        private InternetTimeService $internetTimeService,
        private MobileIntegrityService $integrityService
    )
    {
    }

    public function index(Request $request)
    {
        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        if ($employeeId === null) {
            return response()->json([
                'message' => 'Authenticated user is not linked to an employee.',
                'records' => [],
            ], 200);
        }

        $statusFilter = strtolower(trim((string) $request->input('status', '')));

        $query = $this->workflowService->baseQuery()
            ->where('employeeId', $employeeId)
            ->latest('id');

        if ($statusFilter === 'requested' || $statusFilter === 'pending') {
            $query->where('status', 'pending');
        } elseif (in_array($statusFilter, ['approved', 'rejected'], true)) {
            $query->where('status', $statusFilter);
        }

        if ($request->filled('from') && $request->filled('to')) {
            $query->whereBetween('attDate', [$request->input('from'), $request->input('to')]);
        }

        $records = $query->limit((int) $request->input('limit', 100))->get();

        return response()->json([
            'message' => 'Attendance requests fetched successfully.',
            'records' => $records->map(function (NewAttendanceRequest $row) {
                return [
                    'id' => $row->id,
                    'attDate' => $row->attDate?->format('Y-m-d'),
                    'requestType' => $row->requestType,
                    'deviceType' => $row->deviceType,
                    'requestedInDeviceType' => $row->requestedInDeviceType,
                    'requestedOutDeviceType' => $row->requestedOutDeviceType,
                    'requestedInBiometricMethod' => $row->requestedInBiometricMethod,
                    'requestedOutBiometricMethod' => $row->requestedOutBiometricMethod,
                    'requestedInTime' => $row->requestedInTime?->format('Y-m-d H:i:s'),
                    'requestedOutTime' => $row->requestedOutTime?->format('Y-m-d H:i:s'),
                    'lat' => $row->lat,
                    'lng' => $row->lng,
                    'address' => $row->address,
                    'reason' => $row->reason,
                    'lateMinutes' => $row->lateMinutes !== null ? (int) $row->lateMinutes : null,
                    'outsideWindow' => (bool) $row->outsideWindow,
                    'timeSource' => $row->timeSource,
                    'gpsAccuracyMeters' => $row->gpsAccuracyMeters !== null ? (float) $row->gpsAccuracyMeters : null,
                    'integrityFlags' => $row->integrityFlags,
                    'status' => $row->status === 'pending' ? 'requested' : $row->status,
                    'workflowStage' => $this->workflowService->workflowStageLabel($row),
                    'supervisorStatus' => $row->supervisorStatus,
                    'hrStatus' => $row->hrStatus,
                    'createdAt' => $row->created_at?->format('Y-m-d H:i:s'),
                ];
            }),
        ], 200);
    }

    /**
     * Patch only the location of an existing punch.
     *
     * The app punches the moment the face verifies so the officer is not kept
     * waiting on GPS, then calls this after the fix lands. Only lat/lng/address
     * are touched — the punch time is left exactly as submitted.
     */
    public function updateLocation(Request $request, int $id)
    {
        $validator = Validator::make($request->all(), [
            'lat' => 'required|numeric|between:-90,90',
            'lng' => 'required|numeric|between:-180,180',
            'address' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        $record = NewAttendanceRequest::query()->find($id);

        if (! $record || $employeeId === null || (int) $record->employeeId !== $employeeId) {
            return response()->json([
                'success' => false,
                'message' => 'attendance_request_not_owned',
            ], 422);
        }

        // A punch already carries the place it happened. Letting the app move it
        // later would turn a backfill into an easy way to relocate a punch.
        if ($this->hasCoordinates($record)) {
            $distance = $this->distanceMeters($record->lat, $record->lng, $request->input('lat'), $request->input('lng'));
            if ($distance > self::MAX_LOCATION_CORRECTION_METERS) {
                return response()->json([
                    'success' => false,
                    'message' => 'location_mismatch',
                ], 422);
            }
        }

        // The app patches the fix after the punch lands and does not say which
        // side it belongs to, but it patches the punch it just made, so the
        // freshest side is the one being corrected. Writing the shared triple
        // unconditionally used to relocate both punches to one place.
        $direction = (string) $request->input('direction', '');
        if (! in_array($direction, ['in', 'out'], true)) {
            $inAt = $record->requestedInTime;
            $outAt = $record->requestedOutTime;
            $direction = ($outAt !== null && ($inAt === null || $outAt->greaterThan($inAt)))
                ? 'out'
                : 'in';
        }

        $lat = $request->input('lat');
        $lng = $request->input('lng');
        $address = $request->filled('address') ? $request->input('address') : null;

        if ($direction === 'out') {
            $record->requestedOutLat = $lat;
            $record->requestedOutLng = $lng;
            $record->requestedOutAddress = $address ?? $record->requestedOutAddress;
        } else {
            $record->requestedInLat = $lat;
            $record->requestedInLng = $lng;
            $record->requestedInAddress = $address ?? $record->requestedInAddress;
            $record->lat = $lat;
            $record->lng = $lng;
            if ($address !== null) {
                $record->address = $address;
            }
        }

        $record->save();

        return response()->json([
            'success' => true,
            'message' => 'Location updated.',
            'record' => [
                'id' => $record->id,
                'lat' => $record->lat,
                'lng' => $record->lng,
                'address' => $record->address,
            ],
        ], 200);
    }

    public function store(Request $request)
    {
        // This endpoint only serves the Android app, and an Android punch without
        // a trusted GPS fix is not a punch: it is a claim with nothing behind it.
        // The requirement is not derived from a client-supplied deviceType,
        // otherwise omitting that field would be enough to dodge the check.
        $maxAccuracy = (float) config('attendance.max_gps_accuracy_meters', 100);

        $rules = [
            'direction' => 'required|in:in,out',
            'requestType' => 'nullable|in:self_punch,manual_attendance,punch_correction',
            'attDate' => 'nullable|date',
            'requestedInTime' => 'nullable|date',
            'requestedOutTime' => 'nullable|date',
            'versionCode' => 'nullable|integer|min:0',
            'appVersion' => 'nullable|string|max:50',
            'lat' => 'required|numeric|between:-90,90',
            'lng' => 'required|numeric|between:-180,180',
            'gps_accuracy' => 'required|numeric|min:0|max:' . $maxAccuracy,
            'address' => 'nullable|string|max:255',
            'reason' => 'nullable|string',
            'deviceIdentifier' => 'nullable|string|max:150',
            'deviceName' => 'nullable|string|max:150',
            'deviceModel' => 'nullable|string|max:150',
            'deviceVendor' => 'nullable|string|max:100',
            'gps_mocked' => 'nullable|boolean',
            'gps_timestamp' => 'nullable|date',
            'client_internet_time' => 'nullable|date',
            'time_source' => 'nullable|in:internet,none',
            'biometric_method' => 'nullable|in:face,fingerprint',
            'biometric_authorization_id' => 'nullable|integer',
            'face_verified' => 'nullable|boolean',
            'face_registration' => 'nullable|array',
            'face_registration.avgEmbedding' => 'nullable|array',
            'face_registration.captureEmbeddings' => 'nullable|array',
            'face_registration.adaptiveEmbeddings' => 'nullable|array',
            'face_registration.captureCount' => 'nullable|integer|min:1|max:20',
            'face_registration.zktecoPin' => 'nullable|string|max:50',
            'face_registration.deviceIdentifier' => 'nullable|string|max:150',
            'face_registration.deviceName' => 'nullable|string|max:150',
            'face_registration.deviceModel' => 'nullable|string|max:150',
            'face_registration.deviceVendor' => 'nullable|string|max:100',
            'face_registration.registrationQuality' => 'nullable|array',
            'face_registration.registeredAt' => 'nullable|date',
            'face_registration.appVersion' => 'nullable|string|max:50',
            'face_registration.sdkVersion' => 'nullable|string|max:50',
        ];

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            $failed = array_keys($validator->errors()->toArray());

            if (in_array('lat', $failed, true) || in_array('lng', $failed, true)) {
                return response()->json([
                    'success' => false,
                    'message' => 'gps_required',
                ], 422);
            }

            if (in_array('gps_accuracy', $failed, true)) {
                return response()->json([
                    'success' => false,
                    'message' => 'gps_untrusted',
                ], 422);
            }

            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        // (0, 0) is the null island: the classic "location services are off"
        // placeholder, never a real punch.
        if ((float) $request->input('lat') === 0.0 && (float) $request->input('lng') === 0.0) {
            return response()->json([
                'success' => false,
                'message' => 'gps_required',
            ], 422);
        }

        if ($this->gpsIsUntrusted($request)) {
            return response()->json([
                'success' => false,
                'message' => 'gps_untrusted',
            ], 422);
        }

        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;
        if ($employeeId === null) {
            return response()->json([
                'success' => false,
                'message' => 'Authenticated user is not linked to an employee.',
            ], 422);
        }

        $direction = $request->input('direction');
        $deviceIdentifier = trim((string) ($request->input('deviceIdentifier') ?: ('android-employee-' . $employeeId)));

        // The update screen inside the app is the first line of defence against a
        // stale, backdating build — but it fails open (a manifest fetch that
        // cannot reach GitHub renders the app). The server therefore refuses the
        // punch itself when the build is below the configured minimum, which is
        // the only gate a modified APK cannot skip.
        $versionVerdict = $this->evaluateClientVersion($request);
        if ($versionVerdict['outdated']) {
            return response()->json([
                'success' => false,
                'message' => 'app_outdated',
                'reason' => 'app_outdated',
                'min_version_code' => (int) config('attendance.min_app_version_code', 0),
                'min_version_name' => (string) config('attendance.min_app_version_name', ''),
            ], 426);
        }

        // The device clock is the thing being checked, so it is compared against
        // internet time. A phone whose clock is minutes off could otherwise place
        // its own punch inside the window. Omitting the field used to skip this
        // check entirely, which made it optional in practice; a self punch now
        // has to prove its clock.
        $requestType = trim((string) ($request->input('requestType') ?? 'self_punch'));
        if ($requestType === '') {
            $requestType = 'self_punch';
        }

        $clientInternetTime = $request->input('client_internet_time');
        if (! filled($clientInternetTime) && $requestType === 'self_punch'
            && (bool) config('attendance.require_client_time', true)) {
            return response()->json([
                'success' => false,
                'message' => 'client_time_required',
            ], 422);
        }

        $driftSeconds = null;
        if (filled($clientInternetTime)) {
            $internetNow = $this->internetTimeService->now();
            $driftSeconds = abs(Carbon::parse($clientInternetTime)->getTimestamp() - $internetNow->getTimestamp());

            if ($driftSeconds > (int) config('attendance.max_device_time_drift_seconds', 120)) {
                $this->integrityService->record([
                    'employeeId' => $employeeId,
                    'deviceIdentifier' => $deviceIdentifier,
                    'type' => 'time_drift',
                    'detail' => [
                        'client_internet_time' => Carbon::parse($clientInternetTime)->toIso8601String(),
                        'server_internet_time' => $internetNow->toIso8601String(),
                        'drift_seconds' => $driftSeconds,
                    ],
                    'clientInternetTime' => $clientInternetTime,
                    'deviceTime' => null,
                    'ip' => $request->ip(),
                ], $request);

                return response()->json([
                    'success' => false,
                    'message' => 'device_time_untrusted',
                ], 422);
            }
        }

        $timeSource = $request->input('time_source') === 'none'
            ? null
            : ((filled($clientInternetTime) || $request->input('time_source') === 'internet') ? 'internet' : null);

        // A self punch is a claim about *now*, and everything the app sends is
        // normally already today. What the server refuses is what an honest
        // client cannot produce: a punch from another day or an old replayed
        // one. A timestamp from the future is a phone-clock problem, not a lie
        // worth losing the punch over, so it is clamped to server time and
        // flagged (see `effective.timeAdjusted` in the response). Corrections
        // keep their escape hatch through requestType + reason.
        $clampedEventTime = null;
        $timeAdjusted = false;
        $submittedPunchTime = null;

        if ($requestType === 'self_punch') {
            $punchGuard = $this->evaluatePunchInstant($request, (string) $direction);

            if ($punchGuard['error'] !== null) {
                return response()->json([
                    'success' => false,
                    'message' => $punchGuard['error'],
                    'reason' => $punchGuard['error'],
                    'punch_date' => $punchGuard['punch_date'],
                    'server_date' => $punchGuard['server_date'],
                ], 422);
            }

            if ($punchGuard['future']) {
                $submittedPunchTime = $punchGuard['punch_time'];
                $clampedEventTime = $punchGuard['server_now'];
                $timeAdjusted = true;

                Log::info('Android punch stamped in the future; clamped to server time.', [
                    'employeeId' => $employeeId,
                    'direction' => $direction,
                    'submitted' => $submittedPunchTime,
                    'effective' => $clampedEventTime->toDateTimeString(),
                ]);
            }
        }

        // Check-in and check-out are both windowed. Only a self punch is gated:
        // a correction or a manual entry is someone fixing a record after the
        // fact, and a ZKTeco punch never reaches this endpoint.
        $window = null;
        if ($requestType === 'self_punch') {
            $shift = $this->shiftWindowService->resolve($employeeId);

            // No shift in HR data means no window to enforce: fail open rather
            // than lock an employee out of the app, but resolve the state so the
            // punch still records that it happened without a shift.
            if ($shift !== null) {
                $window = $this->shiftWindowService->evaluateShift($shift, $direction, $this->internetTimeService->now());
            }
        }

        $windowState = $window['state'] ?? 'no_shift';
        $outsideWindow = in_array($windowState, ['late', 'after'], true);
        $lateMinutes = $outsideWindow ? (int) ($window['late_minutes'] ?? 0) : 0;

        if ($outsideWindow) {
            // Only check-in is refused on the window: that is where the
            // shift-start tolerance lives. A check-out is never refused, because
            // the officer already punched in and a closed window must not trap
            // them on site. Lateness is written onto the request either way.
            if ($direction === 'in' && (bool) config('attendance.strict_shift_window', true)) {
                return response()->json([
                    'success' => false,
                    'message' => $this->shiftWindowRefusalMessage($window, $direction),
                    'late_minutes' => $lateMinutes,
                    'shift_state' => $windowState,
                ], 422);
            }

            Log::info('Android punch outside the shift window; accepted and marked late.', [
                'employeeId' => $employeeId,
                'direction' => $direction,
                'shift_state' => $windowState,
                'late_minutes' => $lateMinutes,
                'deviceIdentifier' => $deviceIdentifier,
            ]);
        }

        $this->deviceRegistryService->registerAndroidDevice(
            $user instanceof User ? $user : User::find($user?->id),
            [
                'employeeId' => $employeeId,
                'deviceIdentifier' => $deviceIdentifier,
                'deviceName' => $request->input('deviceName'),
                'deviceModel' => $request->input('deviceModel'),
                'deviceVendor' => $request->input('deviceVendor'),
                'address' => $request->input('address'),
                'lastSyncAt' => now(),
            ]
        );

        $biometric = $this->resolveBiometricPunch(
            $request,
            $user instanceof User ? $user : User::find($user?->id),
            $employeeId,
            (string) $direction,
            $deviceIdentifier
        );

        if ($biometric['error'] !== null) {
            return response()->json([
                'success' => false,
                'message' => $biometric['error'],
            ], 422);
        }

        // Burn the proof before the punch is written: an authorization that
        // cannot be consumed atomically must not produce a fingerprint method.
        if ($biometric['authorization'] instanceof MobileBiometricPunchAuthorization) {
            try {
                $this->proofService->consumeAuthorization($biometric['authorization']);
            } catch (BiometricProofInvalidException $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'biometric_authorization_required',
                ], 422);
            }
        }

        $integrityFlags = [
            'shift_state' => $windowState,
            'gps_mocked' => $request->boolean('gps_mocked'),
            'time_source' => $timeSource,
            'device_time_drift_seconds' => $driftSeconds,
        ];

        if ($timeAdjusted) {
            // The claimed instant is kept beside the corrected one so HR can
            // still see what the phone said.
            $integrityFlags['punch_time_clamped'] = [
                'submitted' => $submittedPunchTime,
                'effective' => $clampedEventTime?->toDateTimeString(),
            ];
        }

        $attendanceRequest = $this->workflowService->submitOrUpdate([
            'actor' => $user instanceof User ? $user : User::find($user?->id),
            'employeeId' => $employeeId,
            'direction' => $direction,
            'requestType' => $request->input('requestType', 'self_punch'),
            'attDate' => $request->input('attDate'),
            // Only set when a future stamp had to be pulled back to server time:
            // an empty value leaves the workflow's own event time untouched.
            'eventTime' => $clampedEventTime?->toDateTimeString(),
            'requestedInTime' => $request->input('requestedInTime'),
            'requestedOutTime' => $request->input('requestedOutTime'),
            'lat' => $request->input('lat'),
            'lng' => $request->input('lng'),
            'address' => $request->input('address'),
            'reason' => $request->input('reason'),
            'deviceType' => 'android',
            'deviceIdentifier' => $deviceIdentifier,
            'biometricMethod' => $biometric['method'],
            'gpsAccuracyMeters' => $request->input('gps_accuracy'),
            'lateMinutes' => $lateMinutes,
            'outsideWindow' => $outsideWindow,
            'timeSource' => $timeSource,
            'integrityFlags' => $integrityFlags,
        ]);

        if ($biometric['authorization'] instanceof MobileBiometricPunchAuthorization) {
            $this->proofService->linkAuthorizationToAttendanceRequest(
                $biometric['authorization'],
                (int) $attendanceRequest->id
            );
        }

        $faceRegistrationPayload = $request->input('face_registration');
        if (is_array($faceRegistrationPayload) && !empty($faceRegistrationPayload)) {
            $this->upsertFaceRegistration(
                userId: (int) $user?->id,
                employeeId: $employeeId,
                payload: $faceRegistrationPayload
            );
        }

        // The ZKTeco side keeps its own copy of the day for its UI. Delivery
        // happens after the response, so a slow or unreachable companion backend
        // can never delay or fail the officer's punch even when
        // QUEUE_CONNECTION=sync; the sweep re-sends whatever did not land. Only
        // self punches travel: a correction is HR's record, not a punch.
        if ($attendanceRequest->requestType === 'self_punch') {
            MirrorMobilePunchToZkteco::dispatchAfterResponse(
                $employeeId,
                (string) $attendanceRequest->attDate?->format('Y-m-d'),
                $attendanceRequest->requestedInTime?->format('Y-m-d H:i:s'),
                $attendanceRequest->requestedOutTime?->format('Y-m-d H:i:s'),
                $attendanceRequest->lat !== null ? (float) $attendanceRequest->lat : null,
                $attendanceRequest->lng !== null ? (float) $attendanceRequest->lng : null,
                $attendanceRequest->address,
                $attendanceRequest->requestedInLat !== null ? (float) $attendanceRequest->requestedInLat : null,
                $attendanceRequest->requestedInLng !== null ? (float) $attendanceRequest->requestedInLng : null,
                $attendanceRequest->requestedInAddress,
                $attendanceRequest->requestedOutLat !== null ? (float) $attendanceRequest->requestedOutLat : null,
                $attendanceRequest->requestedOutLng !== null ? (float) $attendanceRequest->requestedOutLng : null,
                $attendanceRequest->requestedOutAddress
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Attendance request submitted successfully.',
            // What the row actually holds after the merge, not what was sent:
            // an already-approved day keeps its own times.
            'effective' => [
                'inTime' => $attendanceRequest->requestedInTime?->format('Y-m-d H:i:s'),
                'outTime' => $attendanceRequest->requestedOutTime?->format('Y-m-d H:i:s'),
                'timeAdjusted' => $timeAdjusted,
            ],
            'warning' => $timeAdjusted ? 'punch_time_clamped_to_server_time' : null,
            'request' => [
                'id' => $attendanceRequest->id,
                'attDate' => $attendanceRequest->attDate?->format('Y-m-d'),
                'requestType' => $attendanceRequest->requestType,
                'deviceType' => $attendanceRequest->deviceType,
                'requestedInDeviceType' => $attendanceRequest->requestedInDeviceType,
                'requestedOutDeviceType' => $attendanceRequest->requestedOutDeviceType,
                'requestedInBiometricMethod' => $attendanceRequest->requestedInBiometricMethod,
                'requestedOutBiometricMethod' => $attendanceRequest->requestedOutBiometricMethod,
                'requestedInTime' => $attendanceRequest->requestedInTime?->format('Y-m-d H:i:s'),
                'requestedOutTime' => $attendanceRequest->requestedOutTime?->format('Y-m-d H:i:s'),
                'lat' => $attendanceRequest->lat,
                'lng' => $attendanceRequest->lng,
                'gpsAccuracyMeters' => $attendanceRequest->gpsAccuracyMeters !== null ? (float) $attendanceRequest->gpsAccuracyMeters : null,
                'lateMinutes' => $attendanceRequest->lateMinutes !== null ? (int) $attendanceRequest->lateMinutes : null,
                'outsideWindow' => (bool) $attendanceRequest->outsideWindow,
                'timeSource' => $attendanceRequest->timeSource,
                'status' => 'requested',
                'workflowStage' => $this->workflowService->workflowStageLabel($attendanceRequest),
            ],
        ], 201);
    }

    /**
     * The refusal message for a punch that landed outside the shift window.
     *
     * Names the shift, the anchor (shift start for a check-in, shift end for a
     * check-out) and the grace deadline so the employee can see exactly what
     * they missed, and points them at HR for the manual cases.
     *
     * @param  array{state: string, shift: array|null, deadline: string|null, grace_minutes: int, late_minutes: int}  $window
     */
    private function shiftWindowRefusalMessage(array $window, string $direction)
    {
        $isOut = strtolower(trim($direction)) === 'out';
        $label = $isOut ? 'Check-out' : 'Check-in';
        $anchorLabel = $isOut ? 'ended' : 'started';

        $shiftName = trim((string) ($window['shift']['name'] ?? ''));
        $shiftLabel = $shiftName !== '' ? 'your "' . $shiftName . '" shift' : 'your shift';

        $anchor = $isOut
            ? ($window['shift']['end_time'] ?? null)
            : ($window['shift']['start_time'] ?? null);
        $anchorTime = filled($anchor) ? Carbon::parse((string) $anchor)->format('h:i A') : 'an unknown time';

        $grace = (int) ($window['grace_minutes'] ?? 15);

        if (($window['state'] ?? null) === 'after') {
            return $label . ' is closed. ' . ucfirst($shiftLabel) . ' ' . $anchorLabel . ' at ' . $anchorTime
                . ' and the punch window has already closed. Please contact HR if this punch must be recorded.';
        }

        $deadline = filled($window['deadline'] ?? null)
            ? Carbon::parse((string) $window['deadline'])->setTimezone(config('app.timezone'))->format('h:i A')
            : null;

        return $label . ' is closed. ' . ucfirst($shiftLabel) . ' ' . $anchorLabel . ' at ' . $anchorTime
            . ' and the ' . $grace . '-minute grace period '
            . ($deadline !== null ? 'ended at ' . $deadline : 'has passed') . '.'
            . ' Please contact HR if this punch must be recorded.';
    }

    /**
     * Decide whether the calling app is too old to punch.
     *
     * Only a real build number can be compared with `min_app_version_code`.
     * The User-Agent the app has always sent carries a version *name*
     * (`2.2`), so it is compared against `min_app_version_name` instead of
     * being mistaken for a build number — otherwise every current APK would
     * look older than build 126.
     *
     * @return array{outdated: bool, code: int|null, name: string|null}
     */
    private function evaluateClientVersion(Request $request): array
    {
        $minCode = (int) config('attendance.min_app_version_code', 0);
        $minName = trim((string) config('attendance.min_app_version_name', ''));

        if ($minCode <= 0 && $minName === '') {
            return ['outdated' => false, 'code' => null, 'name' => null];
        }

        $explicitCode = $request->input('versionCode');
        $code = is_numeric($explicitCode) ? (int) $explicitCode : null;

        $explicitName = trim((string) $request->input('appVersion'));
        $name = $explicitName !== '' ? $explicitName : null;

        if ($name === null) {
            $agent = (string) $request->header('User-Agent', '');
            if (preg_match('/[A-Za-z]+Attendance\/([0-9][0-9A-Za-z.\-]*)/', $agent, $matches) === 1) {
                $name = $matches[1];
            }
        }

        $outdated = false;

        if ($minCode > 0) {
            // A build number is authoritative when sent; without one the
            // name comparison below is the only evidence available.
            $outdated = $code !== null && $code < $minCode;
        }

        if (! $outdated && $minName !== '' && $name !== null) {
            $outdated = version_compare($name, $minName, '<');
        }

        return ['outdated' => $outdated, 'code' => $code, 'name' => $name];
    }

    /**
     * Decide whether the submitted punch instant is acceptable.
     *
     * Only a replayed or backdated punch is a refusal. A stamp in the future is
     * a phone-clock problem the caller corrects, so it is reported through
     * `future` instead of being turned into an error.
     *
     * @return array{error: string|null, future: bool, punch_time: string|null, punch_date: string|null, server_date: string, server_now: Carbon}
     */
    private function evaluatePunchInstant(Request $request, string $direction): array
    {
        $tz = config('app.timezone');
        $serverNow = $this->internetTimeService->now()->setTimezone($tz);
        $serverDate = $serverNow->toDateString();

        $raw = $direction === 'out'
            ? $request->input('requestedOutTime')
            : $request->input('requestedInTime');

        $hasTimestamp = filled($raw);

        // A punch that reports no timestamp has no instant to check: fall back to
        // its date, and only apply the day rule to it. The age window is about
        // replayed instants, so it must not fire on a date-only payload.
        if (! $hasTimestamp) {
            $raw = $request->input('attDate');
        }

        $guard = [
            'error' => null,
            'future' => false,
            'punch_time' => null,
            'punch_date' => null,
            'server_date' => $serverDate,
            'server_now' => $serverNow,
        ];

        if (! filled($raw)) {
            return $guard;
        }

        $punchAt = Carbon::parse($raw)->setTimezone($tz);
        $punchDate = $punchAt->toDateString();

        $guard['punch_date'] = $punchDate;
        $guard['punch_time'] = $hasTimestamp ? $punchAt->toDateTimeString() : null;

        if ($hasTimestamp) {
            $futureSkew = (int) config('attendance.max_future_skew_seconds', 120);
            if ($punchAt->getTimestamp() - $serverNow->getTimestamp() > $futureSkew) {
                return array_merge($guard, ['future' => true]);
            }
        }

        if ($punchDate !== $serverDate) {
            // A night shift legitimately crosses midnight: a 23:50 check-in can
            // be submitted at 00:10 the next day, and a 06:00 check-out belongs
            // to the shift that started yesterday. Those stay valid; only a
            // punch landing two or more calendar days back is a backdate, and
            // the age window below is the finer guard for everything else.
            $daysBehind = $punchAt->copy()->startOfDay()->diffInDays($serverNow->copy()->startOfDay(), false);

            if ($daysBehind > 1) {
                return array_merge($guard, ['error' => 'backdated_punch']);
            }
        }

        $maxAgeMinutes = (int) config('attendance.max_punch_age_minutes', 720);
        if ($hasTimestamp
            && $maxAgeMinutes > 0
            && $serverNow->getTimestamp() - $punchAt->getTimestamp() > $maxAgeMinutes * 60) {
            return array_merge($guard, ['error' => 'backdated_punch']);
        }

        return $guard;
    }

    /**
     * True when the GPS fix itself cannot be trusted: the OS says it is mocked,
     * or the fix is older than the allowed age when the punch was submitted.
     */
    private function gpsIsUntrusted(Request $request): bool
    {
        if ($request->boolean('gps_mocked')) {
            return true;
        }

        $fixTime = $request->input('gps_timestamp');
        if (! filled($fixTime)) {
            return false;
        }

        $maxAge = (int) config('attendance.max_punch_gps_age_seconds', 120);
        $age = $this->internetTimeService->now()->getTimestamp() - Carbon::parse($fixTime)->getTimestamp();

        return $age > $maxAge;
    }
    private function hasCoordinates(NewAttendanceRequest $record): bool
    {
        if (! is_numeric($record->lat) || ! is_numeric($record->lng)) {
            return false;
        }

        return ! ((float) $record->lat === 0.0 && (float) $record->lng === 0.0);
    }

    /** Great-circle distance in metres (haversine). */
    private function distanceMeters($latFrom, $lngFrom, $latTo, $lngTo): float
    {
        $earthRadius = 6371000.0;
        $latFromRad = deg2rad((float) $latFrom);
        $latToRad = deg2rad((float) $latTo);
        $latDelta = $latToRad - $latFromRad;
        $lngDelta = deg2rad((float) $lngTo - (float) $lngFrom);

        $a = sin($latDelta / 2) ** 2 + cos($latFromRad) * cos($latToRad) * sin($lngDelta / 2) ** 2;

        return 2 * $earthRadius * asin(min(1.0, sqrt($a)));
    }

    /**
     * Derive the biometric method from evidence only.
     *
     * `biometric_method` is a claim, not proof: it is accepted purely to tell
     * us that the caller believes it produced a fingerprint, which without a
     * server-issued authorization is exactly the case that must be refused.
     */
    private function resolveBiometricPunch(
        Request $request,
        ?User $user,
        int $employeeId,
        string $direction,
        string $deviceIdentifier
    ): array {
        $preferences = MobileBiometricCredential::preferencesFrom($user?->mobileBiometricPrefs);
        $fingerprintOnly = $preferences['checkin']['fingerprint'] && ! $preferences['checkin']['face'];

        $claimsFingerprint = strtolower(trim((string) $request->input('biometric_method'))) === 'fingerprint'
            || $request->filled('biometric_authorization_id');

        $authorization = $this->findBiometricAuthorization($request, $employeeId, $direction, $deviceIdentifier);

        if ($authorization) {
            return [
                'method' => 'fingerprint',
                'authorization' => $authorization,
                'error' => null,
            ];
        }

        if ($claimsFingerprint || $fingerprintOnly) {
            return [
                'method' => null,
                'authorization' => null,
                'error' => 'biometric_authorization_required',
            ];
        }

        $faceVerified = $request->boolean('face_verified');

        return [
            'method' => ($preferences['checkin']['face'] && $faceVerified) ? 'face' : null,
            'authorization' => null,
            'error' => null,
        ];
    }

    private function findBiometricAuthorization(
        Request $request,
        int $employeeId,
        string $direction,
        string $deviceIdentifier
    ): ?MobileBiometricPunchAuthorization {
        $authorizationId = $request->input('biometric_authorization_id');

        if (is_numeric($authorizationId)) {
            $authorization = $this->proofService->findAuthorizationById($employeeId, (int) $authorizationId);

            if (! $authorization || (string) $authorization->direction !== $direction) {
                return null;
            }

            $authorizedDevice = trim((string) $authorization->deviceIdentifier);
            if ($authorizedDevice !== '' && $authorizedDevice !== $deviceIdentifier) {
                return null;
            }

            return $authorization;
        }

        return $this->proofService->findValidAuthorization($employeeId, $direction, $deviceIdentifier);
    }

    private function upsertFaceRegistration(int $userId, int $employeeId, array $payload): void
    {
        $existing = FaceRegistrationAndroid::query()
            ->activePrimary()
            ->where('employeeId', $employeeId)
            ->latest('id')
            ->first();

        $target = $existing ?: new FaceRegistrationAndroid();
        if (!$existing) {
            $target->employeeId = $employeeId;
            $target->status = 'active';
            $target->isPrimary = true;
            $target->registrationVersion = 1;
            $target->crBy = $userId;
        }

        $target->zktecoPin = $payload['zktecoPin']
            ?? $target->zktecoPin
            ?? (string) $employeeId;
        $target->deviceCode = $payload['deviceIdentifier']
            ?? $payload['deviceName']
            ?? $target->deviceCode;
        $target->deviceSn = $payload['deviceModel']
            ?? $payload['deviceVendor']
            ?? $target->deviceSn;
        $target->captureCount = (int) ($payload['captureCount'] ?? $target->captureCount ?? 5);
        $target->avgEmbeddingEnc = FaceRegistrationAndroid::encodeEmbeddingBlob($payload['avgEmbedding'] ?? null) ?? $target->avgEmbeddingEnc;
        $target->captureEmbeddingsEnc = FaceRegistrationAndroid::encodeEmbeddingBlob($payload['captureEmbeddings'] ?? null);
        $target->adaptiveEmbeddingsEnc = FaceRegistrationAndroid::encodeEmbeddingBlob($payload['adaptiveEmbeddings'] ?? null);
        $target->registrationQuality = $payload['registrationQuality'] ?? $target->registrationQuality;
        $target->registeredAt = isset($payload['registeredAt']) ? Carbon::parse($payload['registeredAt']) : ($target->registeredAt ?? now());
        $target->appVersion = $payload['appVersion'] ?? $target->appVersion;
        $target->sdkVersion = $payload['sdkVersion'] ?? $target->sdkVersion;
        $target->save();
    }
}
