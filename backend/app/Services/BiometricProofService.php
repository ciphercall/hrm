<?php

namespace App\Services;

use App\Exceptions\BiometricProofInvalidException;
use App\Models\MobileBiometricChallenge;
use App\Models\MobileBiometricCredential;
use App\Models\MobileBiometricPunchAuthorization;

class BiometricProofService
{
    public const CHALLENGE_TTL_SECONDS = 90;

    public const AUTHORIZATION_TTL_SECONDS = 180;

    public function issueChallenge(string $credentialId, string $purpose, ?string $ip = null): array
    {
        MobileBiometricChallenge::query()
            ->where('expiresAt', '<', now()->subMinutes(5))
            ->delete();

        $this->pruneAuthorizations();

        $nonce = $this->base64UrlEncode(random_bytes(32));
        $expiresAt = now()->addSeconds(self::CHALLENGE_TTL_SECONDS);

        MobileBiometricChallenge::query()->create([
            'credentialId' => $credentialId,
            'nonceHash' => hash('sha256', $nonce),
            'purpose' => $purpose,
            'expiresAt' => $expiresAt,
            'ip' => $ip,
        ]);

        return [
            'nonce' => $nonce,
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }

    public function consumeChallenge(string $credentialId, string $nonce, string $purpose): void
    {
        $consumed = MobileBiometricChallenge::query()
            ->where('credentialId', $credentialId)
            ->where('purpose', $purpose)
            ->where('nonceHash', hash('sha256', $nonce))
            ->whereNull('consumedAt')
            ->where('expiresAt', '>', now())
            ->update([
                'consumedAt' => now(),
                'updated_at' => now(),
            ]);

        if ($consumed < 1) {
            throw new BiometricProofInvalidException();
        }
    }

    public function verifySignature(MobileBiometricCredential $credential, string $nonce, string $signature): bool
    {
        $publicKey = $this->opensslPublicKey($credential->getAttribute('publicKey'));
        if ($publicKey === null) {
            return false;
        }

        $binarySignature = base64_decode(trim($signature), true);
        if ($binarySignature === false || $binarySignature === '') {
            return false;
        }

        return openssl_verify($nonce, $binarySignature, $publicKey, OPENSSL_ALGO_SHA256) === 1;
    }

    public function authorizePunch(
        int $employeeId,
        MobileBiometricCredential $credential,
        string $direction,
        ?string $deviceIdentifier
    ): MobileBiometricPunchAuthorization {
        $authorizedAt = now();

        return MobileBiometricPunchAuthorization::query()->create([
            'employeeId' => $employeeId,
            'credentialId' => $credential->credentialId,
            'direction' => $direction,
            'deviceIdentifier' => $deviceIdentifier,
            'authorizedAt' => $authorizedAt,
            'expiresAt' => $authorizedAt->copy()->addSeconds(self::AUTHORIZATION_TTL_SECONDS),
        ]);
    }

    public function findValidAuthorization(
        int $employeeId,
        string $direction,
        ?string $deviceIdentifier = null
    ): ?MobileBiometricPunchAuthorization {
        $query = MobileBiometricPunchAuthorization::query()
            ->usable()
            ->where('employeeId', $employeeId)
            ->where('direction', $direction)
            ->whereIn('credentialId', $this->activeCredentialIds());

        $deviceIdentifier = trim((string) $deviceIdentifier);
        if ($deviceIdentifier !== '') {
            $query->where(function ($inner) use ($deviceIdentifier) {
                $inner->where('deviceIdentifier', $deviceIdentifier)
                    ->orWhereNull('deviceIdentifier');
            });
        }

        return $query->orderByDesc('id')->first();
    }

    public function findAuthorizationById(int $employeeId, int $authorizationId): ?MobileBiometricPunchAuthorization
    {
        return MobileBiometricPunchAuthorization::query()
            ->usable()
            ->where('employeeId', $employeeId)
            ->where('id', $authorizationId)
            ->whereIn('credentialId', $this->activeCredentialIds())
            ->first();
    }

    /**
     * Single conditional UPDATE: two concurrent punches racing on the same
     * authorization can never both resolve to a fingerprint.
     */
    public function consumeAuthorization(MobileBiometricPunchAuthorization $authorization, ?int $attendanceRequestId = null): void
    {
        $consumedAt = now();

        $consumed = MobileBiometricPunchAuthorization::query()
            ->whereKey($authorization->getKey())
            ->whereNull('consumedAt')
            ->where('expiresAt', '>', $consumedAt)
            ->update([
                'consumedAt' => $consumedAt,
                'attendanceRequestId' => $attendanceRequestId,
                'updated_at' => $consumedAt,
            ]);

        if ($consumed !== 1) {
            throw new BiometricProofInvalidException();
        }

        $authorization->forceFill([
            'consumedAt' => $consumedAt,
            'attendanceRequestId' => $attendanceRequestId,
        ]);
    }

    public function linkAuthorizationToAttendanceRequest(
        MobileBiometricPunchAuthorization $authorization,
        int $attendanceRequestId
    ): void {
        MobileBiometricPunchAuthorization::query()
            ->whereKey($authorization->getKey())
            ->update([
                'attendanceRequestId' => $attendanceRequestId,
                'updated_at' => now(),
            ]);

        $authorization->forceFill(['attendanceRequestId' => $attendanceRequestId]);
    }

    public function pruneAuthorizations(): int
    {
        $cutoff = now()->subHour();

        return MobileBiometricPunchAuthorization::query()
            ->where(function ($query) use ($cutoff) {
                $query->where(function ($consumed) use ($cutoff) {
                    $consumed->whereNotNull('consumedAt')
                        ->where('consumedAt', '<', $cutoff);
                })->orWhere('expiresAt', '<', $cutoff);
            })
            ->delete();
    }

    /**
     * Android Keystore holds an EC P-256 key, so anything else (RSA, an
     * unparseable blob) can never produce a signature this service accepts.
     */
    public function isEcP256PublicKey(?string $stored): bool
    {
        $publicKey = $this->opensslPublicKey($stored);
        if ($publicKey === null) {
            return false;
        }

        $details = openssl_pkey_get_details($publicKey);

        return is_array($details)
            && (int) ($details['type'] ?? 0) === OPENSSL_KEYTYPE_EC
            && strtolower((string) ($details['ec']['curve_name'] ?? '')) === 'prime256v1';
    }

    private function activeCredentialIds()
    {
        return MobileBiometricCredential::query()->active()->select('credentialId');
    }

    private function opensslPublicKey(?string $stored)
    {
        $stored = trim((string) $stored);
        if ($stored === '') {
            return null;
        }

        if (str_contains($stored, 'BEGIN PUBLIC KEY')) {
            $pem = $stored;
        } else {
            $der = preg_replace('/\s+/', '', $stored);
            $pem = "-----BEGIN PUBLIC KEY-----\n"
                . chunk_split((string) $der, 64, "\n")
                . "-----END PUBLIC KEY-----\n";
        }

        $publicKey = openssl_pkey_get_public($pem);

        return $publicKey === false ? null : $publicKey;
    }

    private function base64UrlEncode(string $binary): string
    {
        return rtrim(strtr(base64_encode($binary), '+/', '-_'), '=');
    }
}
