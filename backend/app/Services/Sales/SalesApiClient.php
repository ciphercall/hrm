<?php

namespace App\Services\Sales;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * Outbound client for the sales application's `/api/integration/*` surface.
 *
 * Modelled on app/Services/Sync/DealerSyncService.php: base URL, timeout and
 * token come from config/cross_project_sync.php, and a transport failure is a
 * value the caller maps to an HTTP status — never an exception escaping into a
 * half-written JSON response.
 *
 * The token must match `SALES_INTEGRATION_TOKEN` on the sales side. When it is
 * empty the sales application answers 401 by design, so a missing token shows
 * up as a clear upsteam error rather than a silent empty list.
 */
class SalesApiClient
{
    public function __construct()
    {
    }

    public function enabled(): bool
    {
        return trim((string) config('cross_project_sync.sales.base_url')) !== '';
    }

    /**
     * @param  array<string, mixed>  $query
     */
    public function get(string $path, array $query = []): SalesApiResponse
    {
        $base = rtrim((string) config('cross_project_sync.sales.base_url'), '/');
        $timeout = (int) config('cross_project_sync.sales.timeout', 30);
        $token = trim((string) config('cross_project_sync.sales.integration_token', ''));

        if ($base === '') {
            return SalesApiResponse::failure('Sales API base URL is not configured.', 502);
        }

        $request = Http::timeout($timeout)->acceptJson();

        if ($token !== '') {
            $request = $request->withToken($token);
        }

        try {
            $response = $request->get($base.$path, $this->normalizeQuery($query));
        } catch (\Throwable $exception) {
            report($exception);

            return SalesApiResponse::failure('Could not reach the sales service.', 502);
        }

        return $this->wrap($response);
    }

    /**
     * Nested arrays become repeated `key[]=value` pairs, which is what Laravel
     * on the sales side reads back as an array. Empty values are dropped so the
     * sales endpoint never sees `sectorNames[]=`.
     *
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     */
    private function normalizeQuery(array $query): array
    {
        $normalized = [];

        foreach ($query as $key => $value) {
            if ($value === null || $value === '') {
                continue;
            }

            if (is_array($value)) {
                $value = array_values(array_filter(
                    $value,
                    fn ($item) => $item !== null && $item !== ''
                ));

                if ($value === []) {
                    continue;
                }
            }

            $normalized[$key] = $value;
        }

        return $normalized;
    }

    private function wrap(Response $response): SalesApiResponse
    {
        $body = $response->json();

        if (! $response->successful()) {
            $message = is_array($body) && isset($body['message'])
                ? (string) $body['message']
                : 'Sales service returned HTTP '.$response->status().'.';

            return SalesApiResponse::failure($message, $response->status(), is_array($body) ? $body : null);
        }

        return SalesApiResponse::success(is_array($body) ? $body : []);
    }
}
