<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\MobileBiometricCredential;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\TestCase;

/**
 * Face sign-in mints a session from a device-bound credential.
 *
 * It replaced an access token as the credential because a JWT expires after
 * `jwt.ttl` (1440 minutes) and `refresh` blacklists the token it consumes, so
 * face sign-in could only ever work once, and never after a day away.
 *
 * NOTE: not yet executed. The development database is still recovering from an
 * accidental `migrate:fresh`, so the rest of this suite cannot run either.
 * DatabaseTransactions, never RefreshDatabase: this suite runs against the real
 * development database when it is available.
 */
class MobileFaceLoginTest extends TestCase
{
    use DatabaseTransactions;

    private const SECRET = 'test-face-secret-0123456789abcdef';

    private function actor(): array
    {
        $employee = Employee::create([
            'emp_id' => 'FACE-' . strtoupper(substr(md5((string) microtime(true)), 0, 8)),
            'first_name' => 'Face',
            'last_name' => 'Tester',
            'status' => 'approved',
        ]);

        $user = User::factory()->create([
            'employeeId' => (string) $employee->id,
            'mobileAppAccess' => 1,
        ]);

        return [$user, $employee];
    }

    private function enrol(User $user, array $overrides = []): string
    {
        $credentialId = 'face-' . substr(md5((string) microtime(true)), 0, 10);

        $this->withToken(JWTAuth::fromUser($user))
            ->postJson('/api/v1/mobile/biometric-credentials', array_merge([
                'credentialId' => $credentialId,
                'method' => 'face',
                'secret' => self::SECRET,
                'deviceIdentifier' => 'face-test-device',
            ], $overrides))
            ->assertOk()
            ->assertJsonPath('success', true);

        return $credentialId;
    }

    public function test_a_face_credential_mints_a_session(): void
    {
        [$user] = $this->actor();
        $credentialId = $this->enrol($user);

        $this->postJson('/api/v1/mobile/face-login', [
            'credentialId' => $credentialId,
            'secret' => self::SECRET,
            'deviceIdentifier' => 'face-test-device',
            'lat' => 23.8103,
            'lng' => 90.4125,
            'accuracy' => 9.5,
        ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['token', 'token_type', 'expires_in']);

        $stored = MobileBiometricCredential::query()
            ->where('credentialId', $credentialId)
            ->first();

        $this->assertNotNull($stored);
        $this->assertNotNull($stored->lastUsedAt);
        $this->assertSame(23.8103, (float) $stored->lastUsedLatitude);
    }

    public function test_a_wrong_secret_is_rejected(): void
    {
        [$user] = $this->actor();
        $credentialId = $this->enrol($user);

        $this->postJson('/api/v1/mobile/face-login', [
            'credentialId' => $credentialId,
            'secret' => 'not-the-secret-0123456789abcdef',
        ])->assertStatus(401)->assertJsonPath('success', false);
    }

    public function test_an_unknown_credential_is_rejected_the_same_way(): void
    {
        $this->postJson('/api/v1/mobile/face-login', [
            'credentialId' => 'face-does-not-exist',
            'secret' => self::SECRET,
        ])->assertStatus(401)->assertJsonPath('success', false);
    }

    public function test_a_revoked_credential_cannot_sign_in(): void
    {
        [$user] = $this->actor();
        $credentialId = $this->enrol($user);

        MobileBiometricCredential::query()
            ->where('credentialId', $credentialId)
            ->update(['status' => 'revoked', 'revokedAt' => now()]);

        $this->postJson('/api/v1/mobile/face-login', [
            'credentialId' => $credentialId,
            'secret' => self::SECRET,
        ])->assertStatus(401);
    }

    public function test_a_credential_from_another_device_is_rejected(): void
    {
        [$user] = $this->actor();
        $credentialId = $this->enrol($user);

        $this->postJson('/api/v1/mobile/face-login', [
            'credentialId' => $credentialId,
            'secret' => self::SECRET,
            'deviceIdentifier' => 'some-other-phone',
        ])->assertStatus(401);
    }

    public function test_face_login_requires_a_face_credential_not_a_fingerprint_one(): void
    {
        [$user] = $this->actor();
        $credentialId = 'fingerprint-' . substr(md5((string) microtime(true)), 0, 8);

        // A fingerprint row never carries a secret hash, so it can never mint a
        // face session even if its id leaks.
        MobileBiometricCredential::query()->create([
            'employeeId' => (int) $user->employeeId,
            'userId' => (int) $user->id,
            'credentialId' => $credentialId,
            'platform' => 'android',
            'method' => 'fingerprint',
            'deviceIdentifier' => 'face-test-device',
            'algorithm' => 'ES256',
            'publicKey' => 'placeholder',
            'status' => 'active',
            'enrolledAt' => now(),
        ]);

        $this->postJson('/api/v1/mobile/face-login', [
            'credentialId' => $credentialId,
            'secret' => self::SECRET,
        ])->assertStatus(401);
    }
}
