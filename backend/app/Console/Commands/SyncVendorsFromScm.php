<?php

namespace App\Console\Commands;

use App\Services\Sync\VendorSyncService;
use Illuminate\Console\Command;

class SyncVendorsFromScm extends Command
{
    protected $signature = 'hrm:sync-vendors {--dry-run}';

    protected $description = 'Sync vendor master data from the SCM API into sms_vendors';

    public function handle(VendorSyncService $vendorSyncService): int
    {
        if (! config('cross_project_sync.enabled')) {
            $this->info('Cross-project sync is disabled; vendor sync skipped.');

            return self::SUCCESS;
        }

        $result = $vendorSyncService->sync((bool) $this->option('dry-run'));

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
