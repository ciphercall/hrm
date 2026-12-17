<?php

namespace App\Console\Commands;

use App\Models\ZktecoAccessEvent;
use App\Models\ZktecoRawLog;
use Illuminate\Console\Command;

class ZktecoPruneData extends Command
{
    protected $signature = 'zkteco:prune-data
        {--raw-days= : Retain raw audit logs for this many days}
        {--access-days= : Retain parsed access events for this many days}
        {--chunk=1000 : Number of rows to delete per batch}
        {--pretend : Show how many rows would be pruned without deleting them}';

    protected $description = 'Prune old ZKTeco raw audit logs and parsed access events based on retention policy';

    public function handle(): int
    {
        $rawDays = $this->resolveRetentionDays('raw-days', 'zkteco.retention.raw_log_days');
        $accessDays = $this->resolveRetentionDays('access-days', 'zkteco.retention.access_event_days');
        $chunk = max(100, (int) $this->option('chunk'));
        $pretend = (bool) $this->option('pretend');

        $rawCount = 0;
        $accessCount = 0;

        if ($rawDays !== null) {
            $rawCutoff = now()->subDays($rawDays);
            $rawCount = ZktecoRawLog::query()
                ->where('created_at', '<', $rawCutoff)
                ->count();

            $this->line(sprintf(
                'Raw logs older than %d days (%s): %d',
                $rawDays,
                $rawCutoff->toDateTimeString(),
                $rawCount
            ));

            if (! $pretend && $rawCount > 0) {
                $rawCount = $this->deleteRawLogsOlderThan($rawCutoff, $chunk);
            }
        } else {
            $this->line('Raw-log pruning disabled.');
        }

        if ($accessDays !== null) {
            $accessCutoff = now()->subDays($accessDays);
            $accessCount = ZktecoAccessEvent::query()
                ->where('event_time', '<', $accessCutoff)
                ->count();

            $this->line(sprintf(
                'Access events older than %d days (%s): %d',
                $accessDays,
                $accessCutoff->toDateTimeString(),
                $accessCount
            ));

            if (! $pretend && $accessCount > 0) {
                $accessCount = $this->deleteAccessEventsOlderThan($accessCutoff, $chunk);
            }
        } else {
            $this->line('Access-event pruning disabled.');
        }

        if ($pretend) {
            $this->info(sprintf(
                'Pretend only: %d raw logs and %d access events would be pruned.',
                $rawCount,
                $accessCount
            ));

            return self::SUCCESS;
        }

        $this->info(sprintf(
            'Pruned %d raw logs and %d access events.',
            $rawCount,
            $accessCount
        ));

        return self::SUCCESS;
    }

    private function resolveRetentionDays(string $option, string $configKey): ?int
    {
        $value = $this->option($option);

        if ($value === null || $value === '') {
            $value = config($configKey);
        }

        if (! is_numeric($value)) {
            return null;
        }

        $days = (int) $value;

        return $days > 0 ? $days : null;
    }

    private function deleteRawLogsOlderThan($cutoff, int $chunk): int
    {
        $deleted = 0;

        ZktecoRawLog::query()
            ->where('created_at', '<', $cutoff)
            ->select('id')
            ->orderBy('id')
            ->chunkById($chunk, function ($logs) use (&$deleted) {
                $ids = $logs->pluck('id')->all();
                if ($ids === []) {
                    return;
                }

                $deleted += ZktecoRawLog::query()->whereIn('id', $ids)->delete();
            });

        return $deleted;
    }

    private function deleteAccessEventsOlderThan($cutoff, int $chunk): int
    {
        $deleted = 0;

        ZktecoAccessEvent::query()
            ->where('event_time', '<', $cutoff)
            ->select('id')
            ->orderBy('id')
            ->chunkById($chunk, function ($events) use (&$deleted) {
                $ids = $events->pluck('id')->all();
                if ($ids === []) {
                    return;
                }

                $deleted += ZktecoAccessEvent::query()->whereIn('id', $ids)->delete();
            });

        return $deleted;
    }
}