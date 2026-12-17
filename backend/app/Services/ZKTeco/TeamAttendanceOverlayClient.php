<?php

namespace App\Services\ZKTeco;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Server-to-server client for the ZKTeco team-attendance BFF.
 *
 * The browser cannot call attendance.ciphercall.dev directly (cross-origin preflight is
 * rejected in production), so HRM proxies the overlay read on the request path
 * using the existing integration.zkteco_base_url config. No .env change and no
 * queue worker are required.
 */
class TeamAttendanceOverlayClient
{
    public function isConfigured(): bool
    {
        return $this->baseUrl() !== '';
    }

    /**
     * Fetch the merged ZKTeco team-attendance payload for the given query.
     *
     * Returns null when the BFF is unconfigured, unreachable, or answers non-2xx.
     * Never throws: the caller degrades to its HRM-only grid.
     *
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>|null
     */
    public function fetchPayload(array $query, string $token, int $timeoutSeconds = 20): ?array
    {
        $baseUrl = $this->baseUrl();
        $token = trim($token);

        if ($baseUrl === '' || $token === '') {
            return null;
        }

        $query = array_merge($query, ['include_placeholders' => 0]);

        try {
            $response = Http::timeout($timeoutSeconds)
                ->acceptJson()
                ->withToken($token)
                ->get($baseUrl.'/api/v1/team-attendance-details', $query);
        } catch (Throwable $exception) {
            Log::warning('ZKTeco team attendance overlay failed', [
                'message' => $exception->getMessage(),
            ]);

            return null;
        }

        if (! $response->successful()) {
            Log::warning('ZKTeco team attendance overlay rejected', [
                'status' => $response->status(),
            ]);

            return null;
        }

        $payload = $response->json();
        if (! is_array($payload)) {
            return null;
        }

        return self::normalizeDeviceFields($payload);
    }

    /**
     * Fill directional device fields from the day-level device_type /
     * device_identifier ZKTeco carries, so HRM consumers that read
     * inDeviceType/outDeviceType render device meta even when the deployed
     * aggregator has not mapped them yet. Existing directional fields win.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function normalizeDeviceFields(array $payload): array
    {
        $employees = $payload['data']['employees'] ?? null;
        if (! is_array($employees)) {
            return $payload;
        }

        foreach ($employees as &$employee) {
            if (! is_array($employee) || ! is_array($employee['dailyRows'] ?? null)) {
                continue;
            }

            foreach ($employee['dailyRows'] as &$row) {
                if (! is_array($row)) {
                    continue;
                }

                $deviceType = trim((string) ($row['device_type'] ?? ''));
                if ($deviceType === '') {
                    continue;
                }
                $deviceIdentifier = $row['device_identifier'] ?? null;

                if (($row['inTime'] ?? null) !== null && empty($row['inDeviceType'])) {
                    $row['inDeviceType'] = $deviceType;
                    $row['inDeviceIdentifier'] = $row['inDeviceIdentifier'] ?? $deviceIdentifier;
                }

                if (($row['outTime'] ?? null) !== null && empty($row['outDeviceType'])) {
                    $row['outDeviceType'] = $deviceType;
                    $row['outDeviceIdentifier'] = $row['outDeviceIdentifier'] ?? $deviceIdentifier;
                }
            }
            unset($row);
        }
        unset($employee);

        $payload['data']['employees'] = $employees;

        return $payload;
    }

    private function baseUrl(): string
    {
        return rtrim(trim((string) config('integration.zkteco_base_url')), '/');
    }
}
