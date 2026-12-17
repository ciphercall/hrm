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

class MobileBiometricLoginTest extends TestCase
{
    use DatabaseTransactions;
    use BiometricTestHelpers;

    private function employeeUser(array $overrides = []): User
    {
        $employee = $this->newEmployee();

        return User::factory()->create(array_merge([
            'employeeId' => (string) $employee->id,
            'status' => 1,
            'isBanned' => '0',
            'mobileAppAccess' => 1,
        ], $overrides));
    }

    private function loginRequest(string $credentialId, string $nonce, string $signature)
    {
        return $this->postJson('/api/v1/mobile/biometric-login', [
            'credentialId' => $credentialId,
            'nonce' => $nonce,
            'signature' => $signature,
        ]);
    }

    public function test_a_signed_login_challenge_returns_a_token(): void
    {
        $user = $this->employeeUser();
        [$privateKey, $credentialId] = $this->enrollCredential(JWTAuth::fromUser($user), [
            'deviceIdentifier' => 'device-login',
        ]);

        $nonce = $this->challengeNonce($credentialId, 'login');

        $response = $this->loginRequest($credentialId, $nonce, $this->signNonce($privateKey, $nonce));

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('token_type', 'bearer');
        $this->assertNotEmpty($response->json('token'));
        $this->assertIsInt($response->json('expires_in'));
        $this->assertEquals($user->id, $response->json('user.id'));
        $this->assertEquals((int) $user->employeeId, (int) $response->json('user.employeeId'));

        $credential = MobileBiometricCredential::query()->where('credentialId', $credentialId)->first();
        $this->assertNotNull($credential->lastUsedAt);
    }

    public function test_a_nonce_cannot_be_reused(): void
    {
        $user = $this->employeeUser();
        [$privateKey, $credentialId] = $this->enrollCredential(JWTAuth::fromUser($user), [
            'deviceIdentifier' => 'device-replay',
        ]);

        $nonce = $this->challengeNonce($credentialId, 'login');
        $signature = $this->signNonce($privateKey, $nonce);

        $this->loginRequest($credentialId, $nonce, $signature)->assertOk();

        $replay = $this->loginRequest($credentialId, $nonce, $signature);

        $replay->assertStatus(401);
        $replay->assertJsonPath('message', 'biometric_login_failed');
    }

    public function test_a_bad_signature_is_rejected(): void
    {
        $user = $this->employeeUser();
        [, $credentialId] = $this->enrollCredential(JWTAuth::fromUser($user), [
            'deviceIdentifier' => 'device-forged',
        ]);

        [$otherPrivateKey] = $this->newEcKeyPair();

        $nonce = $this->challengeNonce($credentialId, 'login');

        $this->loginRequest($credentialId, $nonce, $this->signNonce($otherPrivateKey, $nonce))
            ->assertStatus(401)
            ->assertJsonPath('message', 'biometric_login_failed');
    }

    public function test_a_revoked_credential_cannot_log_in(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);
        [$privateKey, $credentialId] = $this->enrollCredential($token, [
            'deviceIdentifier' => 'device-revoked',
        ]);

        $this->withToken($token)
            ->deleteJson('/api/v1/mobile/biometric-credentials/' . $credentialId)
            ->assertOk()
            ->assertJsonPath('success', true);

        $challenge = $this->postJson('/api/v1/mobile/biometric-challenge', [
            'credentialId' => $credentialId,
            'purpose' => 'login',
        ]);

        $challenge->assertStatus(401);
        $challenge->assertJsonPath('success', false);
        $challenge->assertJsonPath('message', 'biometric_credential_unknown');

        $nonce = Str::random(43);

        $this->loginRequest($credentialId, $nonce, $this->signNonce($privateKey, $nonce))
            ->assertStatus(401)
            ->assertJsonPath('message', 'biometric_login_failed');
    }

    public function test_mobile_app_access_zero_is_rejected(): void
    {
        $user = $this->employeeUser();
        [$privateKey, $credentialId] = $this->enrollCredential(JWTAuth::fromUser($user), [
            'deviceIdentifier' => 'device-disabled',
        ]);

        $user->forceFill(['mobileAppAccess' => 0])->save();

        $nonce = $this->challengeNonce($credentialId, 'login');

        $this->loginRequest($credentialId, $nonce, $this->signNonce($privateKey, $nonce))
            ->assertStatus(401)
            ->assertJsonPath('message', 'biometric_login_failed');
    }

    public function test_an_unknown_credential_cannot_request_a_challenge(): void
    {
        $this->postJson('/api/v1/mobile/biometric-challenge', [
            'credentialId' => 'does-not-exist',
            'purpose' => 'login',
        ])->assertStatus(401)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'biometric_credential_unknown');
    }

    public function test_an_unknown_and_a_revoked_credential_get_an_identical_challenge_response(): void
    {
        $user = $this->employeeUser();
        $token = JWTAuth::fromUser($user);
        [, $credentialId] = $this->enrollCredential($token, ['deviceIdentifier' => 'device-oracle']);

        $this->withToken($token)
            ->deleteJson('/api/v1/mobile/biometric-credentials/' . $credentialId)
            ->assertOk();

        $revoked = $this->postJson('/api/v1/mobile/biometric-challenge', [
            'credentialId' => $credentialId,
            'purpose' => 'login',
        ]);

        $unknown = $this->postJson('/api/v1/mobile/biometric-challenge', [
            'credentialId' => 'never-enrolled-' . $credentialId,
            'purpose' => 'login',
        ]);

        $this->assertSame($unknown->status(), $revoked->status());
        $this->assertSame($unknown->json(), $revoked->json());
        $this->assertSame(401, $unknown->status());
        $this->assertSame('biometric_credential_unknown', $unknown->json('message'));
    }
}
