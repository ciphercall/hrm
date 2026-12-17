<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FaceRegistrationAndroid;
use App\Models\User;
use App\Services\AttendanceDeviceRegistryService;
use App\Services\AttendanceRequestWorkflowService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class MobileFaceRegistrationController extends Controller
{
    public function __construct(
        private AttendanceRequestWorkflowService $workflowService,
        private AttendanceDeviceRegistryService $deviceRegistryService
    )
    {
    }

    public function show(Request $request)
    {
        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        if ($employeeId === null) {
            return response()->json([
                'message' => 'Authenticated user is not linked to an employee.',
                'face_registration' => null,
            ], 200);
        }

        $faceRegistration = FaceRegistrationAndroid::query()
            ->activePrimary()
            ->where('employeeId', $employeeId)
            ->latest('id')
            ->first();

        return response()->json([
            'message' => 'Face registration fetched successfully.',
            'face_registration' => $faceRegistration?->toMobilePayload(),
        ], 200);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'avgEmbedding' => 'required|array|min:1',
            'captureEmbeddings' => 'nullable|array',
            'adaptiveEmbeddings' => 'nullable|array',
            'captureCount' => 'nullable|integer|min:1|max:20',
            'templateVersion' => 'nullable|integer|min:0',
            'zktecoPin' => 'nullable|string|max:50',
            'deviceIdentifier' => 'nullable|string|max:150',
            'deviceName' => 'nullable|string|max:150',
            'deviceModel' => 'nullable|string|max:150',
            'deviceVendor' => 'nullable|string|max:100',
            'registrationQuality' => 'nullable|array',
            'registeredAt' => 'nullable|date',
            'appVersion' => 'nullable|string|max:50',
            'sdkVersion' => 'nullable|string|max:50',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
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

        $deviceIdentifier = trim((string) ($request->input('deviceIdentifier') ?: ('android-employee-' . $employeeId)));
        $this->deviceRegistryService->registerAndroidDevice(
            $user instanceof User ? $user : User::find($user?->id),
            [
                'employeeId' => $employeeId,
                'deviceIdentifier' => $deviceIdentifier,
                'deviceName' => $request->input('deviceName'),
                'deviceModel' => $request->input('deviceModel'),
                'deviceVendor' => $request->input('deviceVendor'),
                'lastSyncAt' => now(),
            ]
        );

        $current = FaceRegistrationAndroid::query()
            ->activePrimary()
            ->where('employeeId', $employeeId)
            ->latest('id')
            ->first();

        $target = $current ?: new FaceRegistrationAndroid();

        if (!$current) {
            $target->employeeId = $employeeId;
            $target->status = 'active';
            $target->isPrimary = true;
            $target->registrationVersion = 1;
            $target->crBy = $user?->id;
        }

        $target->zktecoPin = $request->input('zktecoPin')
            ?? $target->zktecoPin
            ?? (string) $employeeId;
        $target->deviceCode = $request->input('deviceIdentifier')
            ?? $request->input('deviceName')
            ?? $target->deviceCode;
        $target->deviceSn = $request->input('deviceModel')
            ?? $request->input('deviceVendor')
            ?? $target->deviceSn;
        $target->captureCount = (int) ($request->input('captureCount', $target->captureCount ?? 5));
        // The embedding-pipeline version the client built this template with; it
        // is echoed back so the app can tell whether its model still matches.
        $target->template_version = (int) $request->input('templateVersion', $target->template_version ?? 0);
        $target->avgEmbeddingEnc = FaceRegistrationAndroid::encodeEmbeddingBlob($request->input('avgEmbedding'));
        $target->captureEmbeddingsEnc = FaceRegistrationAndroid::encodeEmbeddingBlob($request->input('captureEmbeddings'));
        $target->adaptiveEmbeddingsEnc = FaceRegistrationAndroid::encodeEmbeddingBlob($request->input('adaptiveEmbeddings'));
        $target->registrationQuality = $request->input('registrationQuality');
        $target->registeredAt = $request->filled('registeredAt')
            ? Carbon::parse($request->input('registeredAt'))
            : ($target->registeredAt ?? now());
        $target->appVersion = $request->input('appVersion');
        $target->sdkVersion = $request->input('sdkVersion');
        $target->save();

        return response()->json([
            'success' => true,
            'message' => 'Face registration saved successfully.',
            'face_registration' => $target->fresh()->toMobilePayload(),
        ], 200);
    }
}
