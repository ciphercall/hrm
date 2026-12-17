<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\BiometricProofInvalidException;
use App\Helpers\LogActivity;
use App\Http\Controllers\Controller;
use App\Models\MobileBiometricCredential;
use App\Models\User;
use App\Services\BiometricProofService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use JWTAuth;

class MobileBiometricController extends Controller
{
    public function __construct(private BiometricProofService $proofService)
    {
    }

    public function challenge(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'credentialId' => 'required|string|max:64',
            'purpose' => 'required|in:login,punch',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $credential = MobileBiometricCredential::query()
            ->where('credentialId', (string) $request->input('credentialId'))
            ->first();

        // Unknown and revoked ids answer identically: a distinguishable reply
        // would let an unauthenticated caller enumerate enrolled credentials.
        if (! $credential || ! $credential->isActive()) {
            return response()->json([
                'success' => false,
                'message' => 'biometric_credential_unknown',
            ], 401);
        }

        $challenge = $this->proofService->issueChallenge(
            (string) $credential->credentialId,
            (string) $request->input('purpose'),
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'nonce' => $challenge['nonce'],
            'expires_at' => $challenge['expires_at'],
        ], 200);
    }

    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'credentialId' => 'required|string|max:64',
            'nonce' => 'required|string|max:512',
            'signature' => 'required|string|max:4096',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $failed = function () {
            return response()->json([
                'success' => false,
                'message' => 'biometric_login_failed',
            ], 401);
        };

        $credential = MobileBiometricCredential::query()
            ->active()
            ->where('credentialId', (string) $request->input('credentialId'))
            ->first();

        if (! $credential) {
            return $failed();
        }

        $user = User::query()->find($credential->userId);
        if (! $user) {
            return $failed();
        }

        if ((int) $user->status !== 1) {
            return $failed();
        }

        if ((int) $user->isBanned === 1) {
            return $failed();
        }

        if ($user->mobileAppAccess !== null && (int) $user->mobileAppAccess === 0) {
            return $failed();
        }

        try {
            $this->proofService->consumeChallenge(
                (string) $credential->credentialId,
                (string) $request->input('nonce'),
                'login'
            );
        } catch (BiometricProofInvalidException $e) {
            return $failed();
        }

        if (! $this->proofService->verifySignature($credential, (string) $request->input('nonce'), (string) $request->input('signature'))) {
            return $failed();
        }

        $credential->forceFill(['lastUsedAt' => now()])->save();

        try {
            LogActivity::addToLog('Biometric login successful for ' . $user->email, $user->id);
        } catch (\Throwable $e) {
            // an unavailable audit store must not cost the user their login
        }

        $token = JWTAuth::fromUser($user);
        $ttlMinutes = (int) config('jwt.ttl', 1440);

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $ttlMinutes * 60,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'employeeId' => $user->employeeId,
                'mobileAppAccess' => $user->mobileAppAccess,
            ],
        ], 200);
    }

    /**
     * Signs in with a device-bound face credential.
     *
     * Unlike the fingerprint path this has nothing to verify cryptographically on
     * the server: the face match happens on the device, against a template only it
     * holds. What the server can guarantee is that the caller holds the secret
     * issued to exactly one enrolled device, so a session is minted from that and
     * not from an expiring access token — which is what made face sign-in die
     * after a day (JWT ttl) or after one use (refresh blacklists the token).
     */
    public function faceLogin(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'credentialId' => 'required|string|max:64',
            'secret' => 'required|string|max:200',
            'deviceIdentifier' => 'nullable|string|max:150',
            'lat' => 'nullable|numeric|between:-90,90',
            'lng' => 'nullable|numeric|between:-180,180',
            'accuracy' => 'nullable|numeric|min:0',
        ]);

        $failed = fn () => response()->json([
            'success' => false,
            'message' => 'Face sign-in could not be verified.',
        ], 401);

        if ($validator->fails()) {
            return $failed();
        }

        $credential = MobileBiometricCredential::query()
            ->where('credentialId', trim((string) $request->input('credentialId')))
            ->where('method', 'face')
            ->active()
            ->first();

        if (! $credential || ! $credential->secretHash) {
            return $failed();
        }

        if (! Hash::check((string) $request->input('secret'), (string) $credential->secretHash)) {
            return $failed();
        }

        $deviceIdentifier = $request->input('deviceIdentifier');
        if (is_string($deviceIdentifier) && $deviceIdentifier !== ''
            && (string) $credential->deviceIdentifier !== $deviceIdentifier) {
            return $failed();
        }

        $user = User::query()->find((int) $credential->userId);

        if (! $user || (int) $user->isBanned === 1) {
            return $failed();
        }

        if ($user->mobileAppAccess !== null && (int) $user->mobileAppAccess === 0) {
            return $failed();
        }

        $credential->forceFill([
            'lastUsedAt' => now(),
            'lastUsedLatitude' => $request->input('lat'),
            'lastUsedLongitude' => $request->input('lng'),
            'lastUsedAccuracyMeters' => $request->input('accuracy'),
        ])->save();

        try {
            LogActivity::addToLog('Face login successful for ' . $user->email, $user->id);
        } catch (\Throwable $e) {
            // an unavailable audit store must not cost the user their login
        }

        $token = JWTAuth::fromUser($user);
        $ttlMinutes = (int) config('jwt.ttl', 1440);

        return response()->json([
            'success' => true,
            'message' => 'Face sign-in accepted.',
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $ttlMinutes * 60,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'employeeId' => $user->employeeId,
                'mobileAppAccess' => $user->mobileAppAccess,
            ],
        ], 200);
    }

    public function punchAuthorization(Request $request, BiometricProofService $proofService)
    {
        $validator = Validator::make($request->all(), [
            'credentialId' => 'required|string|max:64',
            'nonce' => 'required|string|max:512',
            'signature' => 'required|string|max:4096',
            'direction' => 'required|in:in,out',
            'deviceIdentifier' => 'required|string|max:150',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $invalid = function () {
            return response()->json([
                'success' => false,
                'message' => 'biometric_proof_invalid',
            ], 401);
        };

        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        if ($employeeId === null) {
            return response()->json([
                'success' => false,
                'message' => 'Authenticated user is not linked to an employee.',
            ], 422);
        }

        $credential = MobileBiometricCredential::query()
            ->active()
            ->where('credentialId', (string) $request->input('credentialId'))
            ->first();

        if (! $credential || (int) $credential->employeeId !== $employeeId) {
            return $invalid();
        }

        if ($credential->userId && (int) $credential->userId !== (int) $user->id) {
            return $invalid();
        }

        $nonce = (string) $request->input('nonce');

        try {
            $proofService->consumeChallenge((string) $credential->credentialId, $nonce, 'punch');
        } catch (BiometricProofInvalidException $e) {
            return $invalid();
        }

        if (! $proofService->verifySignature($credential, $nonce, (string) $request->input('signature'))) {
            return $invalid();
        }

        $authorization = $proofService->authorizePunch(
            $employeeId,
            $credential,
            (string) $request->input('direction'),
            trim((string) $request->input('deviceIdentifier'))
        );

        return response()->json([
            'success' => true,
            'authorization_id' => $authorization->id,
            'expires_at' => $authorization->expiresAt?->toIso8601String(),
        ], 200);
    }

    public function index(Request $request)
    {
        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        $credentials = $employeeId === null
            ? collect()
            : MobileBiometricCredential::query()
                ->where('employeeId', $employeeId)
                ->orderByDesc('id')
                ->get();

        return response()->json([
            'success' => true,
            'credentials' => $credentials->map(fn (MobileBiometricCredential $credential) => $credential->toMobilePayload())->values(),
            'preferences' => MobileBiometricCredential::preferencesFrom($user?->mobileBiometricPrefs),
        ], 200);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'credentialId' => 'required|string|max:64',
            'method' => 'nullable|in:fingerprint,face',
            'publicKey' => 'required_unless:method,face|nullable|string|max:2048',
            'secret' => 'required_if:method,face|nullable|string|min:32|max:200',
            'keyAlias' => 'nullable|string|max:120',
            'algorithm' => 'nullable|in:ES256',
            'deviceIdentifier' => 'required|string|max:150',
            'deviceName' => 'nullable|string|max:150',
            'deviceModel' => 'nullable|string|max:150',
            'deviceVendor' => 'nullable|string|max:100',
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

        $credentialId = trim((string) $request->input('credentialId'));
        $deviceIdentifier = trim((string) $request->input('deviceIdentifier'));
        $method = (string) ($request->input('method') ?: 'fingerprint');

        if ($method === 'fingerprint') {
            if (! $this->proofService->isEcP256PublicKey((string) $request->input('publicKey'))) {
                return response()->json([
                    'success' => false,
                    'message' => 'invalid_public_key',
                ], 422);
            }
        }

        $existing = MobileBiometricCredential::query()
            ->active()
            ->where('credentialId', $credentialId)
            ->first();

        if ($existing && (int) $existing->employeeId !== $employeeId) {
            return response()->json([
                'success' => false,
                'message' => 'This biometric credential is already enrolled to another employee.',
            ], 422);
        }

        MobileBiometricCredential::query()
            ->active()
            ->where('employeeId', $employeeId)
            ->where('deviceIdentifier', $deviceIdentifier)
            ->where('method', $method)
            ->where('credentialId', '!=', $credentialId)
            ->update([
                'status' => 'revoked',
                'revokedAt' => now(),
                'revokeReason' => 'superseded',
                'updated_at' => now(),
            ]);

        $credential = MobileBiometricCredential::query()->updateOrCreate(
            ['credentialId' => $credentialId],
            [
                'employeeId' => $employeeId,
                'userId' => (int) $user->id,
                'platform' => 'android',
                'method' => $method,
                'deviceIdentifier' => $deviceIdentifier,
                'keyAlias' => $request->input('keyAlias'),
                'algorithm' => (string) ($request->input('algorithm') ?: 'ES256'),
                'publicKey' => $method === 'fingerprint'
                    ? trim((string) $request->input('publicKey'))
                    : null,
                'secretHash' => $method === 'face'
                    ? Hash::make((string) $request->input('secret'))
                    : null,
                'appVersion' => $request->input('appVersion'),
                'sdkVersion' => $request->input('sdkVersion'),
                'status' => 'active',
                'enrolledAt' => now(),
                'revokedAt' => null,
                'revokeReason' => null,
            ]
        );

        return response()->json([
            'success' => true,
            'credential' => $credential->fresh()->toMobilePayload(),
        ], 200);
    }

    public function destroy(Request $request, string $credentialId)
    {
        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        if ($employeeId === null) {
            return response()->json([
                'success' => false,
                'message' => 'Authenticated user is not linked to an employee.',
            ], 422);
        }

        $credential = MobileBiometricCredential::query()
            ->where('credentialId', $credentialId)
            ->where('employeeId', $employeeId)
            ->first();

        if (! $credential) {
            return response()->json([
                'success' => false,
                'message' => 'Biometric credential not found.',
            ], 404);
        }

        $credential->forceFill([
            'status' => 'revoked',
            'revokedAt' => now(),
            'revokeReason' => 'user_disabled',
        ])->save();

        return response()->json([
            'success' => true,
        ], 200);
    }

    public function updatePreferences(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'login' => 'required|array',
            'login.face' => 'required|boolean',
            'login.fingerprint' => 'required|boolean',
            'checkin' => 'required|array',
            'checkin.face' => 'required|boolean',
            'checkin.fingerprint' => 'required|boolean',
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

        $preferences = MobileBiometricCredential::preferencesFrom($request->only(['login', 'checkin']));

        if (! $preferences['checkin']['face'] && ! $preferences['checkin']['fingerprint']) {
            return response()->json([
                'success' => false,
                'message' => 'At least one check-in method must stay enabled.',
            ], 422);
        }

        if ($preferences['login']['fingerprint'] && ! $this->hasActiveCredential($employeeId)) {
            return response()->json([
                'success' => false,
                'message' => 'Enrol a fingerprint on this device before enabling fingerprint login.',
            ], 422);
        }

        // Fingerprint check-in demands a punch authorization, which only an
        // enrolled device key can produce: without one the toggle is a way to
        // lock yourself out of punching at all.
        if ($preferences['checkin']['fingerprint'] && ! $this->hasActiveCredential($employeeId)) {
            return response()->json([
                'success' => false,
                'message' => 'Enrol a fingerprint on this device before enabling fingerprint check-in.',
            ], 422);
        }

        $user->mobileBiometricPrefs = $preferences;
        $user->save();

        return response()->json([
            'success' => true,
            'preferences' => $preferences,
        ], 200);
    }

    private function hasActiveCredential(int $employeeId): bool
    {
        return MobileBiometricCredential::query()
            ->active()
            ->where('employeeId', $employeeId)
            ->exists();
    }
}
