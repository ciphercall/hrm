<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Internet time for attendance decisions.
 *
 * The server clock (and, even more so, the phone clock) is not evidence: a
 * shifted device clock is exactly how a late punch is made to look early. This
 * service samples the `Date` response header of three well-known hosts, keeps
 * the median sample and caches the resulting offset (internet epoch minus
 * `microtime(true)`) so callers can ask for "now" cheaply.
 *
 * It never throws: when every host is unreachable it falls back to the server
 * clock and re-tries after a short while.
 */
class InternetTimeService
{
    /** Cache key holding the offset plus its provenance. */
    public const CACHE_KEY = 'internet_time:offset';

    /** Offset older than this is no longer considered a healthy sample. */
    private const HEALTHY_WINDOW_SECONDS = 600;

    /** Fallback offsets expire quickly so the next request retries the network. */
    private const FALLBACK_CACHE_SECONDS = 60;

    private const CONNECT_TIMEOUT_SECONDS = 2;

    /** Hosts polled for a `Date` header, keyed by the label reported to callers. */
    private const HOSTS = [
        'google' => 'https://www.google.com',
        'cloudflare' => 'https://www.cloudflare.com',
        'microsoft' => 'https://www.microsoft.com',
    ];

    /**
     * Test seam: a callable returning raw samples, used instead of real HTTP.
     *
     * @var callable|null
     */
    protected $downloader;

    /**
     * The current internet time.
     *
     * When Carbon carries a frozen "test now" the frozen clock wins, so the
     * test suite is deterministic and never depends on outbound HTTP. Nothing
     * in production ever freezes the clock.
     */
    public function now(): Carbon
    {
        if (Carbon::hasTestNow()) {
            return Carbon::getTestNow()->copy()->setTimezone(config('app.timezone'));
        }

        return $this->carbonFromEpoch(microtime(true) + $this->offset());
    }

    /** Which host(s) produced the cached offset; null while running on the fallback. */
    public function source(): ?string
    {
        $source = $this->payload()['source'] ?? null;

        return filled($source) ? (string) $source : null;
    }

    /** Number of Date headers that contributed to the cached offset. */
    public function sampleCount(): int
    {
        return (int) ($this->payload()['sample_count'] ?? 0);
    }

    /** Max-min of the contributing instants, in milliseconds. */
    public function spreadMs(): int
    {
        return (int) ($this->payload()['spread_ms'] ?? 0);
    }

    /** True when a real sample is in use and it was computed within 10 minutes. */
    public function isHealthy(): bool
    {
        $payload = $this->payload();

        if (! empty($payload['fallback'])) {
            return false;
        }

        $computedAt = (int) ($payload['computed_wall_time'] ?? 0);

        return $computedAt > 0 && (time() - $computedAt) <= self::HEALTHY_WINDOW_SECONDS;
    }

    /** True while the server clock is standing in for internet time. */
    public function isFallback(): bool
    {
        return (bool) ($this->payload()['fallback'] ?? true);
    }

    /**
     * Replace the HTTP downloader (tests / offline jobs).
     *
     * The callable must return a list of raw samples shaped like
     * `['source' => 'google', 'date' => 1740000000, 'rtt' => 0.35]`.
     */
    public function setDownloader(?callable $downloader): void
    {
        $this->downloader = $downloader;
    }

    /** Drop the cached offset; the next call samples the network again. */
    public function forget(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * Compute and cache the offset from already-collected samples.
     *
     * Public because it is also the offline seam: a caller (or a test) that
     * already knows the Date headers can hand them over without a round trip.
     *
     * @param  array<int, array{source?: string, date: int|float|string, rtt?: float}>  $samples
     * @return array<string, mixed> the cached payload
     */
    public function storeSamples(array $samples): array
    {
        $instants = [];
        $sources = [];

        foreach ($samples as $sample) {
            $date = $sample['date'] ?? null;
            if (! is_numeric($date)) {
                continue;
            }

            $rtt = isset($sample['rtt']) && is_numeric($sample['rtt']) ? (float) $sample['rtt'] : 0.0;

            // The Date header has one-second resolution and was stamped before
            // the answer travelled back, so half the round trip is the best
            // estimate of the moment the remote clock read that value.
            $instants[] = (float) $date + ($rtt / 2);
            $sources[] = (string) ($sample['source'] ?? 'unknown');
        }

        if ($instants === []) {
            return $this->storeFallback();
        }

        sort($instants);

        return $this->remember([
            'offset' => $this->median($instants) - microtime(true),
            'source' => implode(',', array_values(array_unique($sources))),
            'sample_count' => count($instants),
            'spread_ms' => (int) round((max($instants) - min($instants)) * 1000),
            'fallback' => false,
        ], (int) config('attendance.internet_time_cache_seconds', 300));
    }

    /**
     * Cache the server clock as the offset for a short while.
     *
     * @return array<string, mixed>
     */
    public function storeFallback(): array
    {
        return $this->remember([
            'offset' => (float) Carbon::now()->getTimestamp() - microtime(true),
            'source' => null,
            'sample_count' => 0,
            'spread_ms' => 0,
            'fallback' => true,
        ], self::FALLBACK_CACHE_SECONDS);
    }

    /** Refresh the offset now, bypassing the cache. */
    public function refresh(): array
    {
        try {
            $samples = $this->collectSamples();
        } catch (\Throwable $e) {
            $samples = [];
        }

        return $samples === [] ? $this->storeFallback() : $this->storeSamples($samples);
    }

    /** @return array<string, mixed> */
    private function payload(): array
    {
        $cached = Cache::get(self::CACHE_KEY);

        if (is_array($cached) && array_key_exists('offset', $cached)) {
            return $cached;
        }

        return $this->refresh();
    }

    private function offset(): float
    {
        return (float) ($this->payload()['offset'] ?? 0.0);
    }

    private function carbonFromEpoch(float $epoch): Carbon
    {
        return Carbon::createFromFormat('U.u', sprintf('%.6F', $epoch), 'UTC')
            ->setTimezone(config('app.timezone'));
    }

    /**
     * @param  array<int, float>  $sorted
     */
    private function median(array $sorted): float
    {
        $count = count($sorted);
        if ($count === 0) {
            return 0.0;
        }

        $middle = intdiv($count, 2);

        return $count % 2 === 1
            ? (float) $sorted[$middle]
            : (((float) $sorted[$middle - 1] + (float) $sorted[$middle]) / 2);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function remember(array $payload, int $ttl): array
    {
        $payload['computed_at'] = microtime(true);
        $payload['computed_wall_time'] = time();

        Cache::put(self::CACHE_KEY, $payload, max(1, $ttl));

        return $payload;
    }

    /**
     * @return array<int, array{source: string, date: int, rtt: float}>
     */
    protected function collectSamples(): array
    {
        if ($this->downloader !== null) {
            return (array) call_user_func($this->downloader);
        }

        return $this->downloadSamples();
    }

    /**
     * @return array<int, array{source: string, date: int, rtt: float}>
     */
    protected function downloadSamples(): array
    {
        $transferTimes = [];
        $started = microtime(true);

        try {
            $responses = Http::pool(function (Pool $pool) use (&$transferTimes) {
                $requests = [];

                foreach (self::HOSTS as $label => $host) {
                    $transferTimes[$label] = null;

                    $requests[] = $pool->as($label)
                        ->withOptions([
                            'connect_timeout' => self::CONNECT_TIMEOUT_SECONDS,
                            'on_stats' => function ($stats) use (&$transferTimes, $label) {
                                $transferTimes[$label] = (float) $stats->getTransferTime();
                            },
                        ])
                        ->timeout(self::CONNECT_TIMEOUT_SECONDS)
                        ->get($host);
                }

                return $requests;
            });
        } catch (\Throwable $e) {
            return [];
        }

        $finished = microtime(true);
        $samples = [];

        foreach ($responses as $label => $response) {
            if (! $response instanceof Response) {
                continue;
            }

            $epoch = $this->parseDateHeader($response->header('Date'));
            if ($epoch === null) {
                continue;
            }

            $samples[] = [
                'source' => (string) $label,
                'date' => $epoch,
                'rtt' => max(0.0, (float) ($transferTimes[$label] ?? ($finished - $started))),
            ];
        }

        return $samples;
    }

    private function parseDateHeader(?string $header): ?int
    {
        $value = trim((string) $header);
        if ($value === '') {
            return null;
        }

        $epoch = strtotime($value);

        return $epoch === false ? null : (int) $epoch;
    }
}
