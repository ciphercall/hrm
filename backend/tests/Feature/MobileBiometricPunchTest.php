<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\MobileBiometricCredential;
use App\Models\MobileBiometricPunchAuthorization;
use App\Models\NewAttendanceRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

class MobileBiometricPunchTest extends TestCase
{
    use DatabaseTransactions;
    use BiometricTestHelpers;

    private const DEVICE = 'device-punch';

    private User $user;
    private string $token;
    private string $credentialId;
    private $privateKey;

    protected function setUp(): void
    {
        parent::setUp();

        $employee = $this->newEmployee();

        $this->user = User::factory()->create([
            'employeeId' => (string) $employee->id,
            'status' => 1,
            'isBanned' => '0',
            'mobileAppAccess' => 1,
        ]);

        $this->token = JWTAuth::fromUser($this->user);

        [$this->privateKey, $this->credentialId] = $this->enrollCredential($this->token, [
            'deviceIdentifier' => self::DEVICE,
        ]);
    }

    private function setPreferences(bool $loginFace, bool $loginFingerprint, bool $checkinFace, bool $checkinFingerprint): void
    {
        $this->withToken($this->token)
            ->putJson('/api/v1/mobile/biometric-preferences', [
                'login' => ['face' => $loginFace, 'fingerprint' => $loginFingerprint],
                'checkin' => ['face' => $checkinFace, 'fingerprint' => $checkinFingerprint],
            ])
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    private function authorizePunch(string $direction = 'in', ?string $credentialId = null): int
    {
        $credentialId = $credentialId ?: $this->credentialId;

        $nonce = $this->challengeNonce($credentialId, 'punch');

        $response = $this->withToken($this->token)
            ->postJson('/api/v1/mobile/biometric-punch-authorization', [
                'credentialId' => $credentialId,
                'nonce' => $nonce,
                'signature' => $this->signNonce($this->privateKey, $nonce),
                'direction' => $direction,
                'deviceIdentifier' => self::DEVICE,
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);

        return (int) $response->json('authorization_id');
    }

    private function punch(array $overrides = [])
    {
        return $this->withToken($this->token)->postJson('/api/v1/mobile/attendance-requests', array_merge([
            'direction' => 'in',
            'requestType' => 'self_punch',
            'deviceIdentifier' => self::DEVICE,
        ], $this->androidPunchPayload($overrides)));
    }

    public function test_a_fingerprint_only_check_in_without_authorization_is_refused(): void
    {
        $this->setPreferences(true, false, false, true);

        $response = $this->punch();

        $response->assertStatus(422);
        $response->assertJsonPath('success', false);
        $response->assertJsonPath('message', 'biometric_authorization_required');

        $this->assertSame(0, NewAttendanceRequest::query()->count());
    }

    public function test_an_authorized_fingerprint_check_in_is_accepted_and_records_the_method(): void
    {
        $this->setPreferences(true, true, false, true);

        $authorizationId = $this->authorizePunch('in');

        $response = $this->punch(['biometric_authorization_id' => $authorizationId]);

        $response->assertCreated();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('request.requestedInBiometricMethod', 'fingerprint');

        $request = NewAttendanceRequest::query()->first();
        $this->assertSame('fingerprint', $request->requestedInBiometricMethod);

        $authorization = MobileBiometricPunchAuthorization::query()->find($authorizationId);
        $this->assertNotNull($authorization->consumedAt);
        $this->assertSame((int) $request->id, (int) $authorization->attendanceRequestId);
    }

    public function test_an_authorization_is_single_use(): void
    {
        $this->setPreferences(true, false, false, true);

        $authorizationId = $this->authorizePunch('in');

        $this->punch(['biometric_authorization_id' => $authorizationId])->assertCreated();

        $second = $this->punch(['biometric_authorization_id' => $authorizationId, 'direction' => 'out']);

        $second->assertStatus(422);
        $second->assertJsonPath('message', 'biometric_authorization_required');
    }

    public function test_a_face_only_check_in_keeps_the_client_verified_path(): void
    {
        $this->setPreferences(true, false, true, false);

        $response = $this->punch(['biometric_method' => 'face', 'face_verified' => true]);

        $response->assertCreated();
        $response->assertJsonPath('request.requestedInBiometricMethod', 'face');

        $this->assertSame('face', NewAttendanceRequest::query()->first()->requestedInBiometricMethod);
    }

    public function test_an_authorization_from_another_employee_is_rejected(): void
    {
        $this->setPreferences(true, true, false, true);

        $otherEmployee = $this->newEmployee();
        $otherUser = User::factory()->create([
            'employeeId' => (string) $otherEmployee->id,
            'status' => 1,
            'isBanned' => '0',
            'mobileAppAccess' => 1,
        ]);

        [$otherPrivateKey, $otherCredentialId] = $this->enrollCredential(JWTAuth::fromUser($otherUser), [
            'deviceIdentifier' => 'device-other',
        ]);

        $nonce = $this->challengeNonce($otherCredentialId, 'punch');

        $this->withToken($this->token)
            ->postJson('/api/v1/mobile/biometric-punch-authorization', [
                'credentialId' => $otherCredentialId,
                'nonce' => $nonce,
                'signature' => $this->signNonce($otherPrivateKey, $nonce),
                'direction' => 'in',
                'deviceIdentifier' => self::DEVICE,
            ])
            ->assertStatus(401)
            ->assertJsonPath('success', false);

        $this->assertSame(0, MobileBiometricPunchAuthorization::query()->count());
    }

    public function test_a_replayed_punch_nonce_is_rejected(): void
    {
        $nonce = $this->challengeNonce($this->credentialId, 'punch');
        $signature = $this->signNonce($this->privateKey, $nonce);

        $payload = [
            'credentialId' => $this->credentialId,
            'nonce' => $nonce,
            'signature' => $signature,
            'direction' => 'in',
            'deviceIdentifier' => self::DEVICE,
        ];

        $this->withToken($this->token)
            ->postJson('/api/v1/mobile/biometric-punch-authorization', $payload)
            ->assertOk();

        $this->withToken($this->token)
            ->postJson('/api/v1/mobile/biometric-punch-authorization', $payload)
            ->assertStatus(401)
            ->assertJsonPath('success', false);

        $this->assertSame(1, MobileBiometricPunchAuthorization::query()->count());
    }

    public function test_check_out_is_also_gated_by_the_authorization(): void
    {
        $this->setPreferences(true, false, false, true);

        $this->punch(['direction' => 'out'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'biometric_authorization_required');

        $authorizationId = $this->authorizePunch('out');

        $this->punch(['direction' => 'out', 'biometric_authorization_id' => $authorizationId])
            ->assertCreated();

        $this->assertSame('fingerprint', NewAttendanceRequest::query()->first()->requestedOutBiometricMethod);
    }

    public function test_the_saved_credential_belongs_to_the_authenticated_employee(): void
    {
        $credential = MobileBiometricCredential::query()->where('credentialId', $this->credentialId)->first();

        $this->assertSame((int) $this->user->employeeId, (int) $credential->employeeId);
        $this->assertSame((int) $this->user->id, (int) $credential->userId);
    }

    public function test_an_expired_authorization_is_rejected(): void
    {
        $this->setPreferences(true, false, false, true);

        $authorizationId = $this->authorizePunch('in');

        $this->travel(181)->seconds();

        $this->punch(['biometric_authorization_id' => $authorizationId])
            ->assertStatus(422)
            ->assertJsonPath('message', 'biometric_authorization_required');

        $this->assertSame(0, NewAttendanceRequest::query()->count());
        $this->assertNull(MobileBiometricPunchAuthorization::query()->find($authorizationId)->consumedAt);
    }

    public function test_a_login_nonce_cannot_be_used_to_authorize_a_punch(): void
    {
        $nonce = $this->challengeNonce($this->credentialId, 'login');

        $this->withToken($this->token)
            ->postJson('/api/v1/mobile/biometric-punch-authorization', [
                'credentialId' => $this->credentialId,
                'nonce' => $nonce,
                'signature' => $this->signNonce($this->privateKey, $nonce),
                'direction' => 'in',
                'deviceIdentifier' => self::DEVICE,
            ])
            ->assertStatus(401)
            ->assertJsonPath('message', 'biometric_proof_invalid');

        $this->assertSame(0, MobileBiometricPunchAuthorization::query()->count());
    }

    public function test_a_punch_nonce_cannot_be_used_to_log_in(): void
    {
        $nonce = $this->challengeNonce($this->credentialId, 'punch');

        $this->postJson('/api/v1/mobile/biometric-login', [
            'credentialId' => $this->credentialId,
            'nonce' => $nonce,
            'signature' => $this->signNonce($this->privateKey, $nonce),
        ])
            ->assertStatus(401)
            ->assertJsonPath('message', 'biometric_login_failed');
    }

    public function test_an_authorization_from_a_revoked_credential_is_rejected(): void
    {
        $this->setPreferences(true, true, false, true);

        $authorizationId = $this->authorizePunch('in');

        $this->withToken($this->token)
            ->deleteJson('/api/v1/mobile/biometric-credentials/' . $this->credentialId)
            ->assertOk();

        $this->punch(['biometric_authorization_id' => $authorizationId])
            ->assertStatus(422)
            ->assertJsonPath('message', 'biometric_authorization_required');

        $this->assertSame(0, NewAttendanceRequest::query()->count());
        $this->assertNull(MobileBiometricPunchAuthorization::query()->find($authorizationId)->consumedAt);
    }

    public function test_a_claimed_fingerprint_without_authorization_is_refused_when_face_is_enabled(): void
    {
        $this->setPreferences(true, true, true, true);

        $this->punch(['biometric_method' => 'fingerprint', 'face_verified' => true])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'biometric_authorization_required');

        $this->punch(['biometric_authorization_id' => 999999])
            ->assertStatus(422)
            ->assertJsonPath('message', 'biometric_authorization_required');

        $this->assertSame(0, NewAttendanceRequest::query()->count());
    }

    public function test_a_punch_without_a_face_claim_records_no_biometric_method(): void
    {
        $this->setPreferences(true, false, true, false);

        $this->punch()
            ->assertCreated()
            ->assertJsonPath('request.requestedInBiometricMethod', null);

        $this->assertNull(NewAttendanceRequest::query()->first()->requestedInBiometricMethod);
    }
}
