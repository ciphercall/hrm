<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\InternetTimeService;
use Illuminate\Http\JsonResponse;

/**
 * Public internet-time probe.
 *
 * The Android app calls this before a punch so it can send its own view of the
 * time (`client_internet_time`); the server never trusts that value, it only
 * compares it with its own sample.
 */
class InternetTimeController extends Controller
{
    public function __construct(private InternetTimeService $internetTime)
    {
    }

    public function show(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'internet_time' => $this->internetTime->now()->toIso8601String(),
            'source' => $this->internetTime->source(),
            'sample_count' => $this->internetTime->sampleCount(),
            'spread_ms' => $this->internetTime->spreadMs(),
            'healthy' => $this->internetTime->isHealthy(),
            'timezone' => config('app.timezone'),
        ]);
    }
}
