<?php

namespace Tests\Feature;

use App\Services\InternetTimeService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

/**
 * The offset is derived from `Date` response headers, never from the server
 * clock, and every failure path degrades instead of throwing.
 *
 * The samples below are injected through the service's public seam, so nothing
 * here touches the network.
 */
class InternetTimeServiceTest extends TestCase
{
    private const BASE = 1800000000; // 2027-01-15T08:00:00Z

    private InternetTimeService $service;

    protected function setUp(): void
    {
        parent::setUp();

        // A frozen Carbon clock would short-circuit now(); this suite is about
        // the samples, so make sure nothing leaked in from another test.
        Carbon::setTestNow();

        $this->service = app(InternetTimeService::class);
        $this->service->forget();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_the_median_sample_wins(): void
    {
        $payload = $this->service->storeSamples([
            ['source' => 'google', 'date' => self::BASE, 'rtt' => 0.0],
            ['source' => 'cloudflare', 'date' => self::BASE + 4, 'rtt' => 0.0],
            ['source' => 'microsoft', 'date' => self::BASE + 2, 'rtt' => 0.0],
        ]);

        $this->assertSame(3, $payload['sample_count']);
        $this->assertSame(4000, $payload['spread_ms']);
        $this->assertSame('google,cloudflare,microsoft', $payload['source']);
        $this->assertFalse($this->service->isFallback());
        $this->assertTrue($this->service->isHealthy());

        // The median instant is BASE+2, so "now" must land there and not on the
        // server clock (which is nowhere near 2027).
        $this->assertEqualsWithDelta(self::BASE + 2, $this->service->now()->getTimestamp(), 2);
    }

    public function test_half_the_round_trip_is_added_back(): void
    {
        $this->service->storeSamples([
            ['source' => 'google', 'date' => self::BASE, 'rtt' => 2.0],
        ]);

        // The header was truncated to whole seconds and stamped one second
        // before the answer arrived, so the estimated instant is BASE + 1.
        $this->assertEqualsWithDelta(self::BASE + 1, $this->service->now()->getTimestamp(), 1);
        $this->assertSame(1, $this->service->sampleCount());
    }

    public function test_every_host_failing_falls_back_to_the_server_clock(): void
    {
        $this->service->setDownloader(fn () => []);
        $this->service->forget();

        $before = Carbon::now()->getTimestamp();
        $now = $this->service->now();
        $after = Carbon::now()->getTimestamp();

        $this->assertTrue($this->service->isFallback());
        $this->assertFalse($this->service->isHealthy());
        $this->assertNull($this->service->source());
        $this->assertSame(0, $this->service->sampleCount());
        $this->assertSame(0, $this->service->spreadMs());
        $this->assertEqualsWithDelta($before, $now->getTimestamp(), 1);
        $this->assertLessThanOrEqual($after + 1, $now->getTimestamp());

        $cached = Cache::get(InternetTimeService::CACHE_KEY);
        $this->assertIsArray($cached);
        $this->assertTrue($cached['fallback']);
    }

    public function test_the_cached_offset_is_reused_without_downloading_again(): void
    {
        $calls = 0;

        $this->service->setDownloader(function () use (&$calls) {
            $calls++;

            return [['source' => 'google', 'date' => self::BASE, 'rtt' => 0.1]];
        });

        $this->service->forget();

        $first = $this->service->now()->getTimestamp();
        $second = $this->service->now()->getTimestamp();

        $this->assertSame(1, $calls);
        $this->assertEqualsWithDelta($first, $second, 1);
        $this->assertSame('google', $this->service->source());

        // Forgetting it is what forces a re-sample.
        $this->service->forget();
        $this->service->now();

        $this->assertSame(2, $calls);
    }

    public function test_a_frozen_test_clock_wins_over_the_network(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:15:00'));

        $this->service->setDownloader(fn () => throw new \RuntimeException('must not be called'));

        $this->assertSame('2026-03-08 09:15:00', $this->service->now()->format('Y-m-d H:i:s'));
    }
}
