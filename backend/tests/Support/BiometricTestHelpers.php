<?php

namespace Tests\Support;

use App\Models\Employee;
use Illuminate\Support\Str;

trait BiometricTestHelpers
{
    /**
     * The employee schema in this project is dump-driven, so EmployeeFactory
     * still carries columns the live table does not have. Insert only what
     * every deployment is guaranteed to have.
     */
    protected function newEmployee(array $attributes = []): Employee
    {
        return Employee::create(array_merge([
            'emp_id' => 'BIO-' . Str::upper(Str::random(8)),
            'first_name' => 'Biometric',
            'last_name' => 'Test',
            'email' => Str::lower(Str::random(10)) . '@example.test',
            'status' => 'approved',
        ], $attributes));
    }

    /**
     * A GPS fix acceptable to the punch endpoint.
     *
     * Every Android punch must now carry coordinates and an accuracy figure, so
     * any test that posts to /mobile/attendance-requests starts from this.
     */
    protected function androidPunchPayload(array $overrides = []): array
    {
        return array_merge([
            'lat' => 23.8103,
            'lng' => 90.4125,
            'gps_accuracy' => 12.5,
        ], $overrides);
    }

    /**
     * An ECDSA P-256 keypair, the same shape Android Keystore holds.
     *
     * OpenSSL 3 refuses to generate a key until it can read an openssl.cnf, and
     * a bare CLI install (Laragon on Windows, bare php docker images) does not
     * always ship one where OpenSSL looks, so a discovered config is passed
     * only when the plain call fails. Loading and verifying never need it.
     *
     * @return array{0: resource|\OpenSSLAsymmetricKey, 1: string} private key and base64 SPKI DER public key
     */
    protected function newEcKeyPair(): array
    {
        $privateKey = $this->newEcPrivateKey();

        return [$privateKey, $this->publicKeyDerBase64($privateKey)];
    }

    protected function newEcPrivateKey()
    {
        $options = [
            'private_key_type' => OPENSSL_KEYTYPE_EC,
            'curve_name' => 'prime256v1',
        ];

        while (openssl_error_string() !== false) {
            // drain stale errors so a failure is unambiguous
        }

        $privateKey = @openssl_pkey_new($options);

        if ($privateKey === false) {
            $config = $this->opensslConfigFile();

            if ($config !== null) {
                $privateKey = @openssl_pkey_new($options + ['config' => $config]);
            }
        }

        $this->assertNotFalse($privateKey, 'Could not create an EC P-256 key pair.');

        return $privateKey;
    }

    protected function publicKeyPem($privateKey): string
    {
        return (string) (openssl_pkey_get_details($privateKey)['key'] ?? '');
    }

    protected function publicKeyDerBase64($privateKey): string
    {
        return (string) preg_replace('/-----[^-]+-----|\s+/', '', $this->publicKeyPem($privateKey));
    }

    protected function signNonce($privateKey, string $nonce): string
    {
        $signature = '';
        openssl_sign($nonce, $signature, $privateKey, OPENSSL_ALGO_SHA256);

        return base64_encode($signature);
    }

    protected function challengeNonce(string $credentialId, string $purpose = 'login'): string
    {
        $response = $this->postJson('/api/v1/mobile/biometric-challenge', [
            'credentialId' => $credentialId,
            'purpose' => $purpose,
        ]);

        $response->assertOk();
        $response->assertJsonPath('success', true);

        return (string) $response->json('nonce');
    }

    protected function enrollCredential(string $token, array $overrides = []): array
    {
        [$privateKey, $publicKey] = $this->newEcKeyPair();

        $payload = array_merge([
            'credentialId' => (string) Str::uuid(),
            'publicKey' => $publicKey,
            'keyAlias' => 'biometric_key',
            'algorithm' => 'ES256',
            'deviceIdentifier' => 'device-' . Str::lower(Str::random(8)),
            'deviceName' => 'Pixel 8',
            'deviceModel' => 'Pixel 8',
            'deviceVendor' => 'Google',
            'appVersion' => '1.4.0',
            'sdkVersion' => '34',
        ], $overrides);

        $this->withToken($token)
            ->postJson('/api/v1/mobile/biometric-credentials', $payload)
            ->assertOk()
            ->assertJsonPath('success', true);

        return [$privateKey, (string) $payload['credentialId'], $payload];
    }

    private function opensslConfigFile(): ?string
    {
        $phpDir = dirname((string) PHP_BINARY);

        $candidates = array_merge(
            [(string) getenv('OPENSSL_CONF')],
            glob($phpDir . '/extras/ssl/openssl.cnf') ?: [],
            glob(dirname($phpDir, 2) . '/apache/*/conf/openssl.cnf') ?: [],
            ['/etc/ssl/openssl.cnf', '/usr/lib/ssl/openssl.cnf', '/usr/local/ssl/openssl.cnf']
        );

        foreach ($candidates as $candidate) {
            if ($candidate !== '' && is_file($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
