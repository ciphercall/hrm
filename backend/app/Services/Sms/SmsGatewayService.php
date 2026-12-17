<?php

namespace App\Services\Sms;

use App\Models\Sms;
use Illuminate\Support\Facades\Http;

class SmsGatewayService
{
    public function credentials(): ?Sms
    {
        return Sms::query()->latest()->first();
    }

    public function normalizePhone(?string $raw): ?string
    {
        $candidates = preg_split('/[,;\/|]+/', (string) $raw) ?: [];

        foreach ($candidates as $candidate) {
            $normalized = $this->normalizeSingle($candidate);

            if ($normalized !== null) {
                return $normalized;
            }
        }

        return null;
    }

    private function normalizeSingle(?string $raw): ?string
    {
        $digits = preg_replace('/\D+/', '', (string) $raw);

        if (! is_string($digits) || $digits === '') {
            return null;
        }

        if (str_starts_with($digits, '880')) {
            $normalized = $digits;
        } elseif (str_starts_with($digits, '01')) {
            $normalized = '88'.$digits;
        } elseif (str_starts_with($digits, '1') && strlen($digits) === 10) {
            $normalized = '880'.$digits;
        } else {
            return null;
        }

        return preg_match('/^8801[3-9]\d{8}$/', $normalized) === 1 ? $normalized : null;
    }

    public function segments(string $message): int
    {
        return max(1, (int) ceil(mb_strlen($message) / 160));
    }

    public function send(string $phone, string $message): array
    {
        if (config('sms_send.dry_run')) {
            return [
                'ok' => true,
                'dry_run' => true,
                'status' => null,
                'response' => 'dry-run: not sent',
                'error' => null,
            ];
        }

        $sms = $this->credentials();

        if (! $sms || blank($sms->url) || blank($sms->apiKey) || blank($sms->senderId)) {
            throw new \RuntimeException('SMS gateway is not configured. Set the gateway URL, API key and sender ID on Settings → SMS.');
        }

        $type = strtolower(trim((string) $sms->type));
        if (! in_array($type, ['text', 'unicode'], true)) {
            $type = 'text';
        }

        try {
            $response = Http::timeout((int) config('sms_send.timeout'))
                ->retry((int) config('sms_send.retry'), (int) config('sms_send.retry_delay'))
                ->get($sms->url, [
                    'api_key' => $sms->apiKey,
                    'type' => $type,
                    'contacts' => $phone,
                    'senderid' => (string) $sms->senderId,
                    'msg' => $message,
                ]);

            $body = mb_substr($response->body(), 0, 2000);
            $rejected = preg_match('/not\s+submitted|invalid|unauthori[sz]ed|insufficient|failed/i', $body) === 1;
            $ok = $response->successful() && ! $rejected;

            return [
                'ok' => $ok,
                'dry_run' => false,
                'status' => $response->status(),
                'response' => $body,
                'error' => $ok ? null : $body,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'dry_run' => false,
                'status' => null,
                'response' => null,
                'error' => $e->getMessage(),
            ];
        }
    }
}
