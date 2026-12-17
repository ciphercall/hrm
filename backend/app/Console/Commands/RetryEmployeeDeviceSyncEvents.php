<?php

namespace App\Console\Commands;

use App\Models\EmployeeDeviceSyncEvent;
use App\Services\ZKTeco\EmployeeDeviceSyncNotifier;
use Illuminate\Console\Command;

class RetryEmployeeDeviceSyncEvents extends Command
{
    protected $signature = 'hrm:retry-device-sync-events {--limit=100 : Maximum pending events to resend}';

    protected $description = 'Resend employee approve/terminate device events the device platform did not accept (offline, tunnel down, restart)';

    public function handle(EmployeeDeviceSyncNotifier $notifier): int
    {
        $expireHours = max(1, (int) config('integration.device_sync_expire_hours', 24));
        $maxAttempts = max(1, (int) config('integration.device_sync_max_attempts', 5));

        EmployeeDeviceSyncEvent::query()
            ->where('status', EmployeeDeviceSyncEvent::STATUS_PENDING)
            ->where('created_at', '<', now()->subHours($expireHours))
            ->update([
                'status' => EmployeeDeviceSyncEvent::STATUS_FAILED,
                'last_error' => 'expired',
            ]);

        $events = EmployeeDeviceSyncEvent::query()
            ->where('status', EmployeeDeviceSyncEvent::STATUS_PENDING)
            ->orderBy('id')
            ->limit(max(1, (int) $this->option('limit')))
            ->get();

        $sent = 0;
        $failed = 0;

        foreach ($events as $event) {
            if ($event->attempts >= $maxAttempts) {
                $event->status = EmployeeDeviceSyncEvent::STATUS_FAILED;
                $event->last_error = 'attempts_exhausted';
                $event->save();
                $failed++;

                continue;
            }

            $notifier->deliver($event);

            if ($event->status === EmployeeDeviceSyncEvent::STATUS_SENT) {
                $sent++;
            } else {
                $failed++;
            }
        }

        $this->info(sprintf('Device sync events: %d sent, %d still pending.', $sent, $failed));

        return self::SUCCESS;
    }
}
