<?php

use App\Pcns\Events;
use App\Pcns\Outbox;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
|--------------------------------------------------------------------------
| PCNS console commands (required from routes/console.php)
|--------------------------------------------------------------------------
| Notifications are embedded: emit() materialises the inbox rows locally, so
| there is no dispatcher, registry or catalog sync. Only the reminders pass,
| the detector scan and the local demo seed remain.
*/

Artisan::command('pcns:reminders', function () {
    if (! config('pcns.enabled') || ! Schema::hasTable('pcns_rules')) {
        return 0;
    }
    foreach (Events::all() as $eventKey => $def) {
        if (empty($def['reminder_allowed'])) {
            continue;
        }
        $exists = DB::table('pcns_rules')
            ->where('enabled', true)
            ->where('event_key', $eventKey)
            ->where('reminder_minutes', '>', 0)
            ->exists();
        if (! $exists) {
            continue;
        }
        foreach (Events::reminderCandidates($eventKey) as $row) {
            $record = Events::eventRecord($eventKey, $row->id);
            if (! $record) {
                continue;
            }
            DB::transaction(function () use ($eventKey, $record) {
                Outbox::emit($eventKey, $record, [], true);
            });
        }
    }

    return 0;
});

Artisan::command('pcns:scan', function () {
    if (! config('pcns.enabled')) {
        return 0;
    }
    Events::scan();
    $this->info('PCNS detector scan completed.');

    return 0;
});

Artisan::command('pcns:demo-seed', function () {
    if (! Schema::hasTable('pcns_notifications')) {
        $this->error('Run php artisan migrate first.');

        return 1;
    }
    $admin = DB::table('users')->where('isSuperAdmin', '1')->where('status', 1)->orderBy('id')->first()
        ?? DB::table('users')->where('status', 1)->orderBy('id')->first();
    if (! $admin) {
        $this->error('No active user found.');

        return 1;
    }

    $app = Events::app();
    $stamp = 'demo:'.now()->timestamp;

    $leave = Schema::hasTable('leaves')
        ? DB::table('leaves')->whereNull('deleted_at')->where('status', 'pending')->orderByDesc('id')->first()
        : null;

    if ($leave) {
        $event = $app.'.leave.submitted';
        DB::table('pcns_rules')->where('event_key', $event)->update(['enabled' => 1]);
        DB::transaction(function () use ($event, $leave, $stamp) {
            $record = Events::leave($leave->id);
            if ($record) {
                Outbox::emit($event, $record, ['dedupe_suffix' => $stamp]);
            }
        });
        $this->info("PCNS demo event queued for leave #{$leave->id}.");
    } else {
        $employee = Schema::hasTable('employees')
            ? DB::table('employees')->whereNull('deleted_at')->orderBy('id')->first(['id'])
            : null;
        if (! $employee) {
            $this->error('No leave or employee found for the demo notification.');

            return 1;
        }
        $event = $app.'.probation.ending';
        DB::table('pcns_rules')->where('event_key', $event)->update(['enabled' => 1]);
        DB::transaction(function () use ($event, $employee, $stamp) {
            $record = Events::employee($employee->id);
            if ($record) {
                $record->joining_date = now()->subMonths(6)->toDateString();
                $record->probation_end = now()->addDays(7)->toDateString();
                $record->days_remaining = '7';
                Outbox::emit($event, $record, ['dedupe_suffix' => $stamp]);
            }
        });
        $this->info("PCNS demo event queued for employee #{$employee->id}.");
    }

    return 0;
});
