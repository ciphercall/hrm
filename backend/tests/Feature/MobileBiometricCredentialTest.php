<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\MobileBiometricCredential;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

class MobileBiometricCredentialTest extends TestCase
{
    use DatabaseTransactions;
    use BiometricTestHelpers;

    private function employeeUser(): User
    {
        $employee = $this->newEmployee();

        return User::factory()->create([
            'employeeId' => (string) $employee->id,
            'status' => 1,
            'isBanned' => '0',
            'mobileAppAccess' => 1,
        ]);
    }

    public function test_enrolling_a_new_key_supersedes_the_previous_one_for_the_same_device(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);

        [, $firstCredentialId] = $this->enrollCredential($token, ['deviceIdentifier' => 'device-shared']);
        [, $secondCredentialId] = $this->enrollCredential($token, ['deviceIdentifier' => 'device-shared']);

        $first = MobileBiometricCredential::query()->where('credentialId', $firstCredentialId)->first();
        $second = MobileBiometricCredential::query()->where('credentialId', $secondCredentialId)->first();

        $this->assertSame('revoked', $first->status);
        $this->assertSame('superseded', $first->revokeReason);
        $this->assertNotNull($first->revokedAt);

        $this->assertSame('active', $second->status);
        $this->assertSame(1, MobileBiometricCredential::query()
            ->where('employeeId', (int) $user->employeeId)
            ->where('status', 'active')
            ->count());
    }

    public function test_a_credential_id_belonging_to_another_employee_is_rejected(): void
    {
        $owner = $this->employeeUser();
        [, $credentialId] = $this->enrollCredential(JWTAuth::fromUser($owner), ['deviceIdentifier' => 'device-owner']);

        $intruder = $this->employeeUser();
        [, $publicKey] = $this->newEcKeyPair();

        $this->withToken(JWTAuth::fromUser($intruder))
            ->postJson('/api/v1/mobile/biometric-credentials', [
                'credentialId' => $credentialId,
                'publicKey' => $publicKey,
                'algorithm' => 'ES256',
                'deviceIdentifier' => 'device-intruder',
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertSame(
            (int) $owner->employeeId,
            (int) MobileBiometricCredential::query()->where('credentialId', $credentialId)->first()->employeeId
        );
    }

    public function test_fingerprint_login_cannot_be_enabled_without_an_enrolled_credential(): void
    {
        $user = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($user))
            ->putJson('/api/v1/mobile/biometric-preferences', [
                'login' => ['face' => false, 'fingerprint' => true],
                'checkin' => ['face' => true, 'fingerprint' => false],
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_preferences_can_be_saved_once_a_credential_exists(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);
        $this->enrollCredential($token, ['deviceIdentifier' => 'device-prefs']);

        $response = $this->withToken($token)
            ->putJson('/api/v1/mobile/biometric-preferences', [
                'login' => ['face' => false, 'fingerprint' => true],
                'checkin' => ['face' => true, 'fingerprint' => true],
            ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('preferences.login.fingerprint', true);
        $response->assertJsonPath('preferences.checkin.fingerprint', true);

        $this->assertTrue((bool) $user->fresh()->mobileBiometricPrefs['checkin']['fingerprint']);
    }

    public function test_a_check_in_method_must_stay_enabled(): void
    {
        $user = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($user))
            ->putJson('/api/v1/mobile/biometric-preferences', [
                'login' => ['face' => true, 'fingerprint' => false],
                'checkin' => ['face' => false, 'fingerprint' => false],
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_the_credential_list_never_exposes_the_public_key(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);
        [, $credentialId] = $this->enrollCredential($token, ['deviceIdentifier' => 'device-list']);

        $response = $this->withToken($token)->getJson('/api/v1/mobile/biometric-credentials');

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('preferences.login.face', false);
        $response->assertJsonPath('preferences.checkin.fingerprint', false);

        $payload = $response->json('credentials.0');

        $this->assertSame($credentialId, $payload['credentialId']);
        $this->assertArrayNotHasKey('publicKey', $payload);
        $this->assertStringNotContainsString('BEGIN PUBLIC KEY', json_encode($response->json()));
    }

    public function test_a_credential_cannot_be_revoked_by_another_employee(): void
    {
        $owner = $this->employeeUser();
        [, $credentialId] = $this->enrollCredential(JWTAuth::fromUser($owner), ['deviceIdentifier' => 'device-owner-2']);

        $intruder = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($intruder))
            ->deleteJson('/api/v1/mobile/biometric-credentials/' . $credentialId)
            ->assertStatus(404);

        $this->assertSame(
            'active',
            MobileBiometricCredential::query()->where('credentialId', $credentialId)->first()->status
        );
    }

    public function test_disabling_own_credential_marks_it_revoked(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);
        [, $credentialId] = $this->enrollCredential($token, ['deviceIdentifier' => 'device-disable']);

        $this->withToken($token)
            ->deleteJson('/api/v1/mobile/biometric-credentials/' . $credentialId)
            ->assertOk()
            ->assertJsonPath('success', true);

        $credential = MobileBiometricCredential::query()->where('credentialId', $credentialId)->first();

        $this->assertSame('revoked', $credential->status);
        $this->assertSame('user_disabled', $credential->revokeReason);
        $this->assertNotNull($credential->revokedAt);
    }

    public function test_an_enrolled_credential_is_listed_for_its_employee(): void
    {
        $user = $this->employeeUser();
        [, $publicKey] = $this->newEcKeyPair();

        $credential = MobileBiometricCredential::factory()
            ->forUser($user)
            ->create([
                'credentialId' => 'factory-credential-1',
                'publicKey' => $publicKey,
            ]);

        $response = $this->withToken(JWTAuth::fromUser($user))->getJson('/api/v1/mobile/biometric-credentials');

        $response->assertOk();
        $response->assertJsonPath('credentials.0.credentialId', $credential->credentialId);
        $this->assertArrayNotHasKey('publicKey', $response->json('credentials.0'));
    }

    public function test_fingerprint_check_in_cannot_be_enabled_without_an_enrolled_credential(): void
    {
        $user = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($user))
            ->putJson('/api/v1/mobile/biometric-preferences', [
                'login' => ['face' => false, 'fingerprint' => false],
                'checkin' => ['face' => true, 'fingerprint' => true],
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Enrol a fingerprint on this device before enabling fingerprint check-in.');

        $this->assertNull($user->fresh()->mobileBiometricPrefs);
    }

    public function test_face_check_in_can_still_be_enabled_without_a_credential(): void
    {
        $user = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($user))
            ->putJson('/api/v1/mobile/biometric-preferences', [
                'login' => ['face' => true, 'fingerprint' => false],
                'checkin' => ['face' => true, 'fingerprint' => false],
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('preferences.checkin.face', true);
    }

    public function test_a_public_key_that_does_not_parse_as_ec_p256_is_rejected(): void
    {
        $user = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($user))
            ->postJson('/api/v1/mobile/biometric-credentials', [
                'credentialId' => (string) Str::uuid(),
                'publicKey' => base64_encode('this is not a key'),
                'algorithm' => 'ES256',
                'deviceIdentifier' => 'device-bad-key',
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'invalid_public_key');

        $this->assertSame(
            0,
            MobileBiometricCredential::query()->where('deviceIdentifier', 'device-bad-key')->count()
        );
    }

    public function test_an_oversized_public_key_is_rejected_by_the_validator(): void
    {
        $user = $this->employeeUser();

        $this->withToken(JWTAuth::fromUser($user))
            ->postJson('/api/v1/mobile/biometric-credentials', [
                'credentialId' => (string) Str::uuid(),
                'publicKey' => str_repeat('A', 2049),
                'algorithm' => 'ES256',
                'deviceIdentifier' => 'device-huge-key',
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['errors' => ['publicKey']]);
    }

    public function test_a_credential_stored_as_pem_still_verifies(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);

        $privateKey = $this->newEcPrivateKey();
        $publicPem = $this->publicKeyPem($privateKey);
        $credentialId = (string) Str::uuid();

        $this->withToken($token)
            ->postJson('/api/v1/mobile/biometric-credentials', [
                'credentialId' => $credentialId,
                'publicKey' => $publicPem,
                'algorithm' => 'ES256',
                'deviceIdentifier' => 'device-pem',
            ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $nonce = $this->challengeNonce($credentialId, 'login');

        $this->postJson('/api/v1/mobile/biometric-login', [
            'credentialId' => $credentialId,
            'nonce' => $nonce,
            'signature' => $this->signNonce($privateKey, $nonce),
        ])->assertOk()->assertJsonPath('success', true);
    }
}
