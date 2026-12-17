<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\MobileBiometricCredential;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

/**
 * `GET /attendance-devices/registered-biometrics` is the SPA biometrics tab and
 * a cross-repo contract: the row shape here is what the SPA renders, so it is
 * pinned by test rather than left to drift with the model.
 */
class MobileBiometricAdminTest extends TestCase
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

    private function hrApprover(): User
    {
        $employee = $this->newEmployee(['first_name' => 'Hr', 'last_name' => 'Approver']);

        return User::factory()->create([
            'employeeId' => (string) $employee->id,
            'status' => 1,
            'isBanned' => '0',
            'isAdmin' => 1,
        ]);
    }

    private function credentialFor(User $user, array $overrides = []): MobileBiometricCredential
    {
        return MobileBiometricCredential::factory()
            ->forUser($user)
            ->create(array_merge([
                'publicKey' => $this->publicKeyDerBase64($this->newEcPrivateKey()),
            ], $overrides));
    }

    public function test_a_non_hr_user_cannot_list_registered_biometrics(): void
    {
        $this->withToken(JWTAuth::fromUser($this->employeeUser()))
            ->getJson('/api/v1/attendance-devices/registered-biometrics')
            ->assertStatus(403);
    }

    public function test_an_hr_approver_receives_the_spa_credential_shape(): void
    {
        $owner = $this->employeeUser();
        $credential = $this->credentialFor($owner, ['deviceIdentifier' => 'device-admin-shape']);

        $response = $this->withToken(JWTAuth::fromUser($this->hrApprover()))
            ->getJson('/api/v1/attendance-devices/registered-biometrics');

        $response->assertOk();
        $response->assertJsonPath('message', 'Registered mobile biometric credentials fetched successfully.');

        $row = collect($response->json('data'))->firstWhere('credentialId', $credential->credentialId);
        $this->assertNotNull($row);

        $this->assertSame($credential->id, $row['id']);
        $this->assertSame('device-admin-shape', $row['deviceIdentifier']);
        $this->assertSame('android', $row['platform']);
        $this->assertSame('active', $row['status']);
        $this->assertIsString($row['enrolledAt']);
        $this->assertArrayHasKey('lastUsedAt', $row);

        $this->assertSame((int) $owner->employeeId, (int) $row['employee']['id']);
        $this->assertSame('Biometric Test', $row['employee']['name']);
        $this->assertSame(
            (string) Employee::query()->find($owner->employeeId)->emp_id,
            (string) $row['employee']['emp_id']
        );

        $this->assertSame(['fingerprint'], $row['methods']);

        $this->assertSame('active', $row['fingerprint']['status']);
        $this->assertSame($credential->credentialId, $row['fingerprint']['credential_id']);
        $this->assertSame('device-admin-shape', $row['fingerprint']['device_identifier']);
        $this->assertSame('ES256', $row['fingerprint']['algorithm']);
        $this->assertArrayHasKey('enrolled_at', $row['fingerprint']);
        $this->assertArrayHasKey('last_used_at', $row['fingerprint']);

        $this->assertArrayHasKey('face', $row);
        $this->assertNull($row['face']);

        $this->assertArrayNotHasKey('publicKey', $row);
        $this->assertStringNotContainsString('BEGIN PUBLIC KEY', json_encode($row));
    }

    public function test_an_hr_approver_can_revoke_a_credential_and_the_row_turns_revoked(): void
    {
        $credential = $this->credentialFor($this->employeeUser(), ['deviceIdentifier' => 'device-admin-revoke']);

        $token = JWTAuth::fromUser($this->hrApprover());

        $revoke = $this->withToken($token)
            ->postJson('/api/v1/attendance-devices/registered-biometrics/' . $credential->credentialId . '/revoke');

        $revoke->assertOk();
        $revoke->assertJsonPath('data.status', 'revoked');
        $revoke->assertJsonPath('data.methods', []);
        $revoke->assertJsonPath('data.fingerprint.status', 'revoked');

        $stored = MobileBiometricCredential::query()->where('credentialId', $credential->credentialId)->first();
        $this->assertSame('revoked', $stored->status);
        $this->assertSame('admin_revoked', $stored->revokeReason);
        $this->assertNotNull($stored->revokedAt);

        $list = $this->withToken($token)->getJson('/api/v1/attendance-devices/registered-biometrics');
        $list->assertOk();

        $row = collect($list->json('data'))->firstWhere('credentialId', $credential->credentialId);
        $this->assertSame('revoked', $row['status']);
        $this->assertSame([], $row['methods']);
    }

    public function test_a_non_hr_user_cannot_revoke_a_credential(): void
    {
        $credential = $this->credentialFor($this->employeeUser(), ['deviceIdentifier' => 'device-admin-denied']);

        $this->withToken(JWTAuth::fromUser($this->employeeUser()))
            ->postJson('/api/v1/attendance-devices/registered-biometrics/' . $credential->credentialId . '/revoke')
            ->assertStatus(403);

        $this->assertSame(
            'active',
            MobileBiometricCredential::query()->where('credentialId', $credential->credentialId)->first()->status
        );
    }
}
