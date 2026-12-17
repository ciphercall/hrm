<?php

namespace App\Console\Commands;

use App\Jobs\MirrorMobilePunchToZkteco;
use App\Models\NewAttendanceRequest;
use Illuminate\Console\Command;

/**
 * Re-send mobile self punches that never reached the ZKTeco backend.
 *
 * Selected rows are the ones never mirrored, or mirrored before their last
 * change (`mirrored_at < updated_at`), so an evening check-out re-sends the
 * whole day instead of only the new out-punch.
 */
class MirrorMobileAttendanceToZkteco extends Command
{
    protected $signature = 'mobile-attendance:mirror-zkteco
        {--days=7 : How far back to look for unmirrored days}
        {--dry-run : Report what would be sent without queueing anything}';

    protected $description = 'Mirror HRM mobile self punches to the ZKTeco backend';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $days = max(0, (int) $this->option('days'));

        if (trim((string) config('integration.zkteco_base_url')) === ''
            || trim((string) config('integration.service_token')) === '') {
            $this->warn('INTEGRATION_ZKTECO_BASE_URL / INTEGRATION_SERVICE_TOKEN are not configured; nothing to mirror.');

            return self::SUCCESS;
        }

        $from = now()->subDays($days)->toDateString();

        $query = NewAttendanceRequest::query()
            ->where('requestType', 'self_punch')
            ->where('attDate', '>=', $from)
            ->where(function ($query) {
                $query->whereNull('mirrored_at')
                    ->orWhereColumn('mirrored_at', '<', 'updated_at');
            })
            ->orderBy('attDate')
            ->orderBy('id');

        $scanned = 0;
        $mirrored = 0;
        $skipped = 0;

        foreach ($query->cursor() as $row) {
            $scanned++;

            $attDate = $row->attDate?->format('Y-m-d');
            $inTime = $row->requestedInTime?->format('Y-m-d H:i:s');
            $outTime = $row->requestedOutTime?->format('Y-m-d H:i:s');

            if ($attDate === null || ($inTime === null && $outTime === null)) {
                $skipped++;

                continue;
            }

            if ($dryRun) {
                $this->line(sprintf(
                    'would mirror employee %d %s in=%s out=%s',
                    (int) $row->employeeId,
                    $attDate,
                    $inTime ?? '-',
                    $outTime ?? '-'
                ));

                $mirrored++;

                continue;
            }

            MirrorMobilePunchToZkteco::dispatch(
                (int) $row->employeeId,
                $attDate,
                $inTime,
                $outTime,
                $row->lat !== null ? (float) $row->lat : null,
                $row->lng !== null ? (float) $row->lng : null,
                $row->address,
                $row->requestedInLat !== null ? (float) $row->requestedInLat : null,
                $row->requestedInLng !== null ? (float) $row->requestedInLng : null,
                $row->requestedInAddress,
                $row->requestedOutLat !== null ? (float) $row->requestedOutLat : null,
                $row->requestedOutLng !== null ? (float) $row->requestedOutLng : null,
                $row->requestedOutAddress
            );

            $mirrored++;
        }

        $summary = sprintf(
            '%s %d of %d day(s) since %s; %d skipped.',
            $dryRun ? 'Dry run:' : 'Queued',
            $mirrored,
            $scanned,
            $from,
            $skipped
        );

        $this->info($summary);

        return self::SUCCESS;
    }
}
