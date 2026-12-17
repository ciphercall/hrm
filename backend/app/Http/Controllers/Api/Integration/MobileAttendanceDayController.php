<?php

namespace App\Http\Controllers\Api\Integration;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Services\MobileAttendanceMirrorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * One attendance day pushed into HRM by the ZKTeco side.
 *
 * The span merge (earliest in, latest out) makes the two copies of
 * `new_attendance_requests` converge, so a day can be re-sent as often as the
 * caller likes: the second identical call changes nothing.
 */
class MobileAttendanceDayController extends Controller
{
    public function __construct(private MobileAttendanceMirrorService $mirror)
    {
    }

    public function store(Request $request): JsonResponse
    {
        // Service-token gate for the machine-to-machine mirror. The route stays
        // outside the auth guards by convention, but when HRM has a token
        // provisioned the caller must present it — the ZKTeco job always sends
        // one when configured. An unprovisioned token keeps the old open
        // behavior so existing deployments do not break on deploy.
        $serviceToken = trim((string) config('integration.service_token', ''));
        if ($serviceToken !== '' && ! hash_equals($serviceToken, (string) $request->bearerToken())) {
            return response()->json([
                'success' => false,
                'message' => 'unauthorized',
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'employeeId' => 'required|integer|min:1',
            'attDate' => 'required|date_format:Y-m-d',
            'inTime' => 'nullable|date_format:Y-m-d H:i:s',
            'outTime' => 'nullable|date_format:Y-m-d H:i:s',
            'requestType' => 'nullable|in:self_punch,manual_attendance,punch_correction,zkteco_daily_span,hikvision_daily_span',
            'origin' => 'nullable|string|max:20',
            'deviceType' => 'nullable|in:android,zkteco,hikvision,mixed',
            'deviceIdentifier' => 'nullable|string|max:120',
            'inDeviceType' => 'nullable|in:android,zkteco,hikvision,mixed',
            'outDeviceType' => 'nullable|in:android,zkteco,hikvision,mixed',
            'inDeviceIdentifier' => 'nullable|string|max:120',
            'outDeviceIdentifier' => 'nullable|string|max:120',
            'requestedInBiometricMethod' => 'nullable|string|max:20',
            'requestedOutBiometricMethod' => 'nullable|string|max:20',
            'lat' => 'nullable|numeric|between:-90,90',
            'lng' => 'nullable|numeric|between:-180,180',
            'address' => 'nullable|string|max:255',
            'inLat' => 'nullable|numeric|between:-90,90',
            'inLng' => 'nullable|numeric|between:-180,180',
            'inAddress' => 'nullable|string|max:255',
            'outLat' => 'nullable|numeric|between:-90,90',
            'outLng' => 'nullable|numeric|between:-180,180',
            'outAddress' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'validation_failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $employeeId = (int) $request->input('employeeId');

        if (! Employee::query()->whereKey($employeeId)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'unknown_employee',
            ], 422);
        }

        // `origin` is informational only: a mirrored payload is stored, never
        // forwarded back, so the two sides cannot ping-pong the same day.
        $day = $this->mirror->ingest(
            employeeId: $employeeId,
            attDate: (string) $request->input('attDate'),
            inTime: $request->input('inTime'),
            outTime: $request->input('outTime'),
            requestType: (string) ($request->input('requestType') ?: 'self_punch'),
            origin: (string) ($request->input('origin') ?: 'zkteco'),
            lat: is_numeric($request->input('lat')) ? (float) $request->input('lat') : null,
            lng: is_numeric($request->input('lng')) ? (float) $request->input('lng') : null,
            address: filled($request->input('address')) ? (string) $request->input('address') : null,
            inLat: is_numeric($request->input('inLat')) ? (float) $request->input('inLat') : null,
            inLng: is_numeric($request->input('inLng')) ? (float) $request->input('inLng') : null,
            inAddress: filled($request->input('inAddress')) ? (string) $request->input('inAddress') : null,
            outLat: is_numeric($request->input('outLat')) ? (float) $request->input('outLat') : null,
            outLng: is_numeric($request->input('outLng')) ? (float) $request->input('outLng') : null,
            outAddress: filled($request->input('outAddress')) ? (string) $request->input('outAddress') : null,
            deviceType: filled($request->input('deviceType')) ? (string) $request->input('deviceType') : null,
            deviceIdentifier: filled($request->input('deviceIdentifier')) ? (string) $request->input('deviceIdentifier') : null,
            inDeviceType: filled($request->input('inDeviceType')) ? (string) $request->input('inDeviceType') : null,
            outDeviceType: filled($request->input('outDeviceType')) ? (string) $request->input('outDeviceType') : null,
            inDeviceIdentifier: filled($request->input('inDeviceIdentifier')) ? (string) $request->input('inDeviceIdentifier') : null,
            outDeviceIdentifier: filled($request->input('outDeviceIdentifier')) ? (string) $request->input('outDeviceIdentifier') : null,
            requestedInBiometricMethod: filled($request->input('requestedInBiometricMethod')) ? (string) $request->input('requestedInBiometricMethod') : null,
            requestedOutBiometricMethod: filled($request->input('requestedOutBiometricMethod')) ? (string) $request->input('requestedOutBiometricMethod') : null,
        );

        return response()->json($day, 200);
    }
}
