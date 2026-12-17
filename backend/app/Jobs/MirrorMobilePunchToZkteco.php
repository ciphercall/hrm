<?php

namespace App\Jobs;

use App\Models\NewAttendanceRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

/**
 * Push one mobile attendance day to the ZKTeco backend.
 *
 * HRM owns the mobile punches; the ZKTeco app keeps its own copy so its UI can
 * show them. A failed push leaves `mirrored_at` null, which is what
 * `mobile-attendance:mirror-zkteco` sweeps up later.
 */
class MirrorMobilePunchToZkteco implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;

    /** Seconds to wait before each retry: 10 s, 60 s, 300 s. */
    public $backoff = [10, 60, 300];

    public function __construct(
        public int $employeeId,
        public string $attDate,
        public ?string $inTime = null,
        public ?string $outTime = null,
        public ?float $lat = null,
        public ?float $lng = null,
        public ?string $address = null,
        public ?float $inLat = null,
        public ?float $inLng = null,
        public ?string $inAddress = null,
        public ?float $outLat = null,
        public ?float $outLng = null,
        public ?string $outAddress = null
    ) {
    }

    public function handle(): void
    {
        $baseUrl = rtrim(trim((string) config('integration.zkteco_base_url')), '/');
        $token = trim((string) config('integration.service_token'));

        // A deployment without a companion backend mirrors nothing, and must
        // not fill the failed-jobs table for it. The token is optional: it is
        // sent when provisioned, and the receiver decides.
        if ($baseUrl === '') {
            return;
        }

        $client = Http::timeout(10)->acceptJson();
        if ($token !== '') {
            $client = $client->withToken($token);
        }

        $response = $client
            ->post($baseUrl . '/api/v1/integration/mobile-attendance-day', [
                'employeeId' => $this->employeeId,
                'attDate' => $this->attDate,
                'inTime' => $this->inTime,
                'outTime' => $this->outTime,
                'requestType' => 'self_punch',
                'origin' => 'hrm',
                'lat' => $this->lat,
                'lng' => $this->lng,
                'address' => $this->address,
                'inLat' => $this->inLat,
                'inLng' => $this->inLng,
                'inAddress' => $this->inAddress,
                'outLat' => $this->outLat,
                'outLng' => $this->outLng,
                'outAddress' => $this->outAddress,
            ]);

        if ($response->successful()) {
            $this->markMirrored();

            return;
        }

        Log::warning('ZKTeco mobile punch mirror rejected.', [
            'employeeId' => $this->employeeId,
            'attDate' => $this->attDate,
            'status' => $response->status(),
            'attempt' => $this->attempts(),
        ]);

        // Throwing is what reaches the backoff/tries; the sweep is the fallback
        // once they are exhausted.
        throw new RuntimeException('zkteco_mirror_failed:' . $response->status());
    }

    public function failed(?Throwable $e): void
    {
        Log::warning('ZKTeco mobile punch mirror gave up; the sweep will retry.', [
            'employeeId' => $this->employeeId,
            'attDate' => $this->attDate,
            'error' => $e?->getMessage(),
        ]);
    }

    private function markMirrored(): void
    {
        // toBase() so Eloquent does not touch updated_at: `mirrored_at` must not
        // land before it, otherwise the sweep would re-send the same day forever.
        NewAttendanceRequest::query()
            ->where('employeeId', $this->employeeId)
            ->where('attDate', $this->attDate)
            ->where('requestType', 'self_punch')
            ->toBase()
            ->update(['mirrored_at' => now()]);
    }
}
