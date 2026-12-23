<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
  /**
   * Define the application's command schedule.
   *
   * @param  \Illuminate\Console\Scheduling\Schedule  $schedule
   * @return void
   */
  protected function schedule(Schedule $schedule)
  {
    if (config('zkteco.retention.prune_enabled', true)) {
      $schedule
        ->command('zkteco:prune-data')
        ->dailyAt((string) config('zkteco.retention.schedule', '03:15'))
        ->withoutOverlapping();
    }

    if (config('cross_project_sync.enabled')) {
      $schedule->command('hrm:sync-dealers')->dailyAt('01:20')->withoutOverlapping();
      $schedule->command('hrm:sync-vendors')->dailyAt('01:35')->withoutOverlapping();
    }

    // PCNS embedded notifications: emit() materialises the inbox rows locally,
    // so there is no dispatcher step. Reminders run every minute and the two
    // date-driven detectors scan hourly.
    $schedule->command('pcns:reminders')->everyMinute()->withoutOverlapping();
    $schedule->command('pcns:scan')->hourly()->withoutOverlapping();
  }

  /**
   * Register the commands for the application.
   *
   * @return void
   */
  protected function commands()
  {
    $this->load(__DIR__ . '/Commands');

    require base_path('routes/console.php');
  }
}
