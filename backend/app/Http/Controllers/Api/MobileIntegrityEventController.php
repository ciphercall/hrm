<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MobileIntegrityEvent;
use App\Services\MobileIntegrityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Integrity reports raised by the Android app.
 *
 * The app is the only component that can see a mocked location provider or a
 * clock that jumped, so it reports what it saw and the server keeps the record
 * next to the punch instead of silently discarding it.
 */
class MobileIntegrityEventController extends Controller
{
    public function __construct(private MobileIntegrityService $integrityService)
    {
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'type' => 'required|string|in:' . implode(',', MobileIntegrityEvent::TYPES),
            'detail' => 'nullable|array',
            'deviceIdentifier' => 'required|string|max:150',
            'deviceName' => 'nullable|string|max:150',
            'clientInternetTime' => 'nullable|date',
            'deviceTime' => 'nullable|date',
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
        $deviceIdentifier = trim((string) $request->input('deviceIdentifier'));

        $event = $this->integrityService->record([
            'employeeId' => $employeeId,
            'deviceIdentifier' => $deviceIdentifier,
            'type' => (string) $request->input('type'),
            'detail' => array_filter([
                'device_name' => $request->input('deviceName'),
                'user_id' => $user?->id,
            ] + (array) ($request->input('detail') ?? []), fn ($value) => $value !== null),
            'clientInternetTime' => $request->input('clientInternetTime'),
            'deviceTime' => $request->input('deviceTime'),
            'ip' => $request->ip(),
        ], $request);

        $this->integrityService->flagDevice($deviceIdentifier);

        return response()->json([
            'success' => true,
            'id' => (int) $event->id,
            'recorded_at' => $event->created_at?->toIso8601String(),
        ], 200);
    }
}
