<?php

namespace App\Console\Commands;

use App\Services\Sync\DealerSyncService;
use Illuminate\Console\Command;

class SyncDealersFromSales extends Command
{
    protected $signature = 'hrm:sync-dealers {--dry-run}';

    protected $description = 'Sync dealer master data from the Sales API into sms_dealers';

    public function handle(DealerSyncService $dealerSyncService): int
    {
        if (! config('cross_project_sync.enabled')) {
            $this->info('Cross-project sync is disabled; dealer sync skipped.');

            return self::SUCCESS;
        }

        $result = $dealerSyncService->sync((bool) $this->option('dry-run'));

        $this->table(['Metric', 'Value'], [
            ['Created', $result['created'] ?? 0],
            ['Updated', $result['updated'] ?? 0],
            ['Deleted', $result['deleted'] ?? 0],
            ['Skipped', $result['skipped'] ?? 0],
            ['Total', $result['total'] ?? 0],
            ['Pages', $result['pages'] ?? 0],
            ['Status', ($result['ok'] ?? false) ? 'ok' : 'skipped'],
        ]);

        $this->line((string) ($result['message'] ?? ''));

        if (! empty($result['dry_run'])) {
            $this->warn('Dry run: no local rows were changed.');
        }

        return self::SUCCESS;
    }
}
