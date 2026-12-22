<?php

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

/*
|--------------------------------------------------------------------------
| Console Routes
|--------------------------------------------------------------------------
|
| This file is where you may define all of your Closure based console
| commands. Each Closure is bound to a command instance allowing a
| simple approach to interacting with your IO methods.
|
*/

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// PCNS commands: pcns:dispatch, pcns:reminders, pcns:scan, pcns:sync-registry,
// pcns:sync-catalog, pcns:bootstrap, pcns:demo-seed.
require __DIR__.'/pcns-console.php';

// Laravel 8 has no Schedule facade; the console kernel binds the singleton
// before this file is loaded, so resolving it from the container is safe.
if (trim((string) config('integration.zkteco_base_url')) !== '') {
    app(Schedule::class)
        ->command('mobile-attendance:mirror-zkteco')
        ->everyFifteenMinutes()
        ->withoutOverlapping();

    // Approve/terminate device events whose HTTP call failed are resent here.
    // The device app retries the offline *devices*; this retries the *event*.
    if (config('integration.device_sync_enabled', true)) {
        app(Schedule::class)
            ->command('hrm:retry-device-sync-events')
            ->everyFiveMinutes()
            ->withoutOverlapping();
    }
}

