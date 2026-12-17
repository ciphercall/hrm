<?php

namespace Database\Factories;

use App\Models\Employee;
use App\Models\MobileBiometricCredential;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class MobileBiometricCredentialFactory extends Factory
{
    protected $model = MobileBiometricCredential::class;

    public function definition()
    {
        return [
            'employeeId' => Employee::factory(),
            'userId' => User::factory(),
            'credentialId' => (string) Str::uuid(),
            'platform' => 'android',
            'deviceIdentifier' => 'device-' . Str::lower(Str::random(8)),
            'keyAlias' => 'biometric_key',
            'algorithm' => 'ES256',
            'publicKey' => '',
            'appVersion' => '1.4.0',
            'sdkVersion' => '34',
            'status' => 'active',
            'enrolledAt' => now(),
        ];
    }

    public function forUser(User $user): self
    {
        return $this->state(fn () => [
            'userId' => $user->id,
            'employeeId' => (int) $user->employeeId,
        ]);
    }

    public function revoked(string $reason = 'user_disabled'): self
    {
        return $this->state(fn () => [
            'status' => 'revoked',
            'revokedAt' => now(),
            'revokeReason' => $reason,
        ]);
    }
}
