<?php

use App\Pcns\Access;
use App\Pcns\Client;
use App\Pcns\Events;
use App\Pcns\Outbox;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
|--------------------------------------------------------------------------
| PCNS console commands (required from routes/console.php)
|--------------------------------------------------------------------------
*/

Artisan::command('pcns:dispatch {--limit=100} {--resume} {--force}', function () {
    if ($this->option('resume')) {
        cache()->forget('pcns-paused');
    }
    if (cache('pcns-paused')) {
        $this->error('Dispatch paused. Verify credentials before --resume.');

        return 1;
    }
    $i = 0;
    for (; $i < (int) $this->option('limit') && Outbox::dispatchOne((bool) $this->option('force')); $i++) {
    }
    $this->info("Attempted $i deliveries.");

    return 0;
});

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

Artisan::command('pcns:sync-registry {--routes : Legacy alias}', function () {
    if (config('pcns.sandbox')) {
        $this->warn('Sandbox mode: registry sync skipped.');

        return 0;
    }
    $routes = [];
    foreach (Events::routes() as $key => $r) {
        $routes[] = [
            'route_key' => $key,
            'url_pattern' => $r['url_pattern'],
            'label' => $r['label'],
        ];
    }
    $types = [];
    foreach (Events::all() as $key => $def) {
        $types[] = [
            'event_key' => $key,
            'schema_version' => $def['schema_version'],
            'record_type' => $def['record_type'],
            'route_key' => $def['route_key'],
            'default_priority' => $def['default_priority'],
            'mandatory' => (bool) $def['mandatory'],
        ];
    }
    $res = Client::sync(
        'applications/'.config('pcns.app').'/schema',
        ['routes' => $routes, 'event_types' => $types],
    );
    $this->info('Registry synced: '.count($routes).' routes, '.count($types).' event types.');

    return 0;
});

Artisan::command('pcns:sync-catalog', function () {
    if (! config('pcns.enabled') || config('pcns.sandbox')) {
        return 0;
    }
    $users = Access::catalogUsers();
    foreach (array_chunk($users, 500) as $chunk) {
        Client::sync('applications/'.config('pcns.app').'/catalog', ['users' => $chunk]);
    }
    Client::sync(
        'applications/'.config('pcns.app').'/catalog',
        ['companies' => Access::catalogCompanies()],
    );
    $this->info('Catalog synced: '.count($users).' users.');

    return 0;
});

Artisan::command('pcns:demo-seed', function () {
    if (! Schema::hasTable('pcns_outbox')) {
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

    if (! config('pcns.sandbox')) {
        foreach (range(1, 10) as $i) {
            if (! Outbox::dispatchOne(true)) {
                break;
            }
        }
    }

    return 0;
});

Artisan::command('pcns:bootstrap {--demo}', function () {
    $this->call('pcns:sync-registry');
    $this->call('pcns:sync-catalog');
    if ($this->option('demo')) {
        $this->call('pcns:demo-seed');
    }

    return 0;
});
