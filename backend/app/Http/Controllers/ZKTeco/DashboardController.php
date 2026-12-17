<?php

namespace App\Http\Controllers\ZKTeco;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\ZktecoAccessEvent;
use App\Models\ZktecoDeviceCommand;
use App\Models\ZktecoDeviceStatus;
use App\Models\ZktecoDeviceUser;
use App\Models\ZktecoRawLog;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Main dashboard view.
     */
    public function index()
    {
        return view('zkteco.dashboard');
    }

    /**
     * API: Dashboard summary statistics.
     */
    public function stats()
    {
        $stats = Cache::remember(
            'zkteco.dashboard.stats.v3',
            now()->addSeconds((int) config('zkteco.dashboard.stats_cache_seconds', 15)),
            function () {
                $knownDeviceSns = $this->knownDashboardDeviceSns();
                $totalUsers = $this->dashboardUserCollection($knownDeviceSns)->count();

                return [
                    'total_logs' => ZktecoRawLog::count(),
                    'devices' => $this->dashboardDevices(),
                    'endpoint_stats' => ZktecoRawLog::query()
                        ->selectRaw('endpoint, method, count(*) as cnt, max(created_at) as last_hit')
                        ->groupBy('endpoint', 'method')
                        ->orderByDesc('cnt')
                        ->get(),
                    'upload_stats' => ZktecoRawLog::query()
                        ->where('endpoint', '/iclock/cdata')
                        ->where('method', 'POST')
                        ->selectRaw("COALESCE(JSON_UNQUOTE(JSON_EXTRACT(query_params, '$.table')), '(none)') as table_name, count(*) as cnt")
                        ->groupBy('table_name')
                        ->pluck('cnt', 'table_name'),
                    'today_events' => ZktecoAccessEvent::query()
                        ->where('event_category', 'access')
                        ->where('event_time', '>=', now()->startOfDay())
                        ->count(),
                    'total_users' => $totalUsers,
                ];
            }
        );

        return response()->json($stats);
    }

    /**
     * API: Real-time access events (rtlog) — paginated.
     */
    public function accessEvents(Request $request)
    {
        $page = max(1, (int) $request->query('page', 1));
        $perPage = min(max((int) ($request->query('per_page', 25)), 1), 100);
        $sortBy = (string) $request->query('sort_by', 'time');
        $sortDirection = strtolower((string) $request->query('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';
        $sortMap = [
            'time' => 'event_time',
            'device_sn' => 'device_sn',
            'pin' => 'pin',
            'event_label' => 'event_label',
            'door' => 'door_number',
            'in_out' => 'in_out_label',
            'verify_label' => 'verify_label',
        ];
        $orderColumn = $sortMap[$sortBy] ?? 'event_time';

        $query = ZktecoAccessEvent::query()
            ->with('employee:id,emp_id,first_name,last_name')
            ->where('event_category', 'access');

        $range = strtolower(trim((string) $request->query('range', '')));
        if ($range !== '') {
            $since = match ($range) {
                '1h' => now()->subHour(),
                '24h' => now()->subDay(),
                '7d' => now()->subDays(7),
                'today' => now()->startOfDay(),
                default => null,
            };

            if ($since) {
                $query->where('event_time', '>=', $since);
            }
        }

        if ($request->filled('device_sn')) {
            $query->where('device_sn', trim((string) $request->query('device_sn')));
        }

        if ($request->filled('pin')) {
            $pin = trim((string) $request->query('pin'));
            $query->whereRaw('CAST(pin AS CHAR) like ?', ["%{$pin}%"]);
        }

        if ($request->filled('direction')) {
            $query->where('in_out_label', strtolower(trim((string) $request->query('direction'))));
        }

        if ($request->filled('verify')) {
            $query->where('verify_label', ucfirst(strtolower(trim((string) $request->query('verify')))));
        }

        if ($request->filled('search')) {
            $needle = trim((string) $request->query('search'));
            $query->where(function ($builder) use ($needle) {
                $builder
                    ->where('device_sn', 'like', "%{$needle}%")
                    ->orWhere('event_label', 'like', "%{$needle}%")
                    ->orWhere('event_category', 'like', "%{$needle}%")
                    ->orWhere('verify_label', 'like', "%{$needle}%")
                    ->orWhereRaw('CAST(pin AS CHAR) like ?', ["%{$needle}%"])
                    ->orWhereHas('employee', function ($employeeQuery) use ($needle) {
                        $employeeQuery
                            ->where('emp_id', 'like', "%{$needle}%")
                            ->orWhereRaw("trim(concat(coalesce(first_name, ''), ' ', coalesce(last_name, ''))) like ?", ["%{$needle}%"]);
                    });
            });
        }

        $paginated = $query
            ->orderBy($orderColumn, $sortDirection)
            ->paginate($perPage, ['*'], 'page', $page);

        $events = collect($paginated->items())->map(function (ZktecoAccessEvent $event) {
            $employee = $event->employee;

            return [
                'id' => $event->id,
                'device_sn' => $event->device_sn,
                'time' => optional($event->event_time)->toDateTimeString(),
                'pin' => $event->pin ? (string) $event->pin : '0',
                'employee' => $employee ? [
                    'id' => $employee->id,
                    'emp_id' => $employee->emp_id,
                    'name' => trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? '')),
                ] : $this->fallbackEmployee((int) ($event->pin ?? 0)),
                'card_no' => data_get($event->payload, 'cardno', ''),
                'event_code' => $event->event_code,
                'event_label' => $event->event_label,
                'event_category' => $event->event_category,
                'door' => (string) $event->door_number,
                'in_out' => $event->in_out_label,
                'verify_type' => $event->verify_type,
                'verify_label' => $event->verify_label,
                'index' => $event->event_index,
                'mask_flag' => $event->mask_detected ? 'Yes' : 'No',
                'temperature' => $event->temperature,
                'recorded_at' => optional($event->recorded_at)->toDateTimeString(),
            ];
        })->values();

        return response()->json([
            'events' => $events,
            'current_page' => $paginated->currentPage(),
            'last_page' => $paginated->lastPage(),
            'total' => $paginated->total(),
            'per_page' => $paginated->perPage(),
        ]);
    }

    /**
     * API: Device status (rtstate) — paginated.
     */
    public function deviceStatus(Request $request)
    {
        $page = max(1, (int) $request->query('page', 1));
        $perPage = min(max((int) ($request->query('per_page', 20)), 1), 100);
        $sortBy = (string) $request->query('sort_by', 'time');
        $sortDirection = strtolower((string) $request->query('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';

        $sortMap = [
            'time' => 'status_time',
            'device_sn' => 'device_sn',
            'sensor' => 'sensor',
            'relay' => 'relay',
            'door' => 'door',
            'alarm' => 'alarm',
        ];
        $orderColumn = $sortMap[$sortBy] ?? 'status_time';

        $paginated = ZktecoDeviceStatus::query()
            ->when($request->filled('sn'), function ($query) use ($request) {
                $query->where('device_sn', trim((string) $request->query('sn')));
            })
            ->orderBy($orderColumn, $sortDirection)
            ->paginate($perPage, ['*'], 'page', $page);

        $states = collect($paginated->items())
            ->map(fn (ZktecoDeviceStatus $status) => [
                'id' => $status->id,
                'device_sn' => $status->device_sn,
                'recorded_at' => optional($status->recorded_at)->toDateTimeString(),
                'entries' => [[
                    'time' => optional($status->status_time)->toDateTimeString(),
                    'sensor' => $status->sensor,
                    'relay' => $status->relay,
                    'alarm' => $status->alarm,
                    'door' => $status->door,
                ]],
            ])
            ->values();

        return response()->json([
            'states'       => $states,
            'current_page' => $paginated->currentPage(),
            'last_page'    => $paginated->lastPage(),
            'total'        => $paginated->total(),
            'per_page'     => $paginated->perPage(),
        ]);
    }

    /**
     * API: Users synced from device (tabledata/user) — paginated.
     */
    public function users(Request $request)
    {
        $page    = max(1, (int) $request->query('page', 1));
        $perPage = min(max((int) ($request->query('per_page', 25)), 1), 100);
        $knownDeviceSns = $this->knownDashboardDeviceSns();

        $allUsers = $this->dashboardUserCollection($knownDeviceSns);

        if ($request->filled('device_sn')) {
            $deviceSn = trim((string) $request->query('device_sn'));
            $allUsers = $allUsers
                ->filter(fn ($user) => (string) $user->device_sn === $deviceSn)
                ->values();
        }

        if ($request->filled('search')) {
            $needle = strtolower(trim((string) $request->query('search')));
            $allUsers = $allUsers
                ->filter(function ($user) use ($needle) {
                    $haystack = strtolower(implode(' ', array_filter([
                        (string) $user->device_sn,
                        (string) $user->pin,
                        (string) $user->name,
                        (string) ($user->employee?->emp_id ?? ''),
                        trim((string) (($user->employee?->first_name ?? '') . ' ' . ($user->employee?->last_name ?? ''))),
                    ])));

                    return $needle === '' || str_contains($haystack, $needle);
                })
                ->values();
        }

        if ($request->filled('sync_status')) {
            $desiredStatus = strtolower(trim((string) $request->query('sync_status')));
            $allCommandSummaries = $this->commandSummaryLookupForUsers($allUsers);
            $allUsers = $allUsers
                ->filter(function ($user) use ($allCommandSummaries, $desiredStatus) {
                    $summary = $allCommandSummaries->get($this->userCommandLookupKey($user), $this->emptyCommandSummary());

                    return $this->resolveSyncStatus($summary) === $desiredStatus;
                })
                ->values();
        }

        $sortBy = (string) $request->query('sort_by', 'synced_at');
        $sortDirection = strtolower((string) $request->query('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allUsers = $this->sortDashboardUsers($allUsers, $sortBy, $sortDirection);

        $total = $allUsers->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $safePage = min($page, $lastPage);
        $pagedUsers = $allUsers->forPage($safePage, $perPage)->values();
        $commandSummaries = $this->commandSummaryLookupForUsers($pagedUsers);

        $users = $pagedUsers->map(function ($user) use ($commandSummaries) {
            $summary = $commandSummaries->get($this->userCommandLookupKey($user), $this->emptyCommandSummary());
            $syncStatus = $this->resolveSyncStatus($summary);

            return [
                'id' => $user->id,
                'device_sn' => $user->device_sn,
                'pin' => $user->pin,
                'name' => $user->name,
                'employee' => $user->employee ? [
                    'id' => $user->employee->id,
                    'emp_id' => $user->employee->emp_id,
                    'name' => trim(($user->employee->first_name ?? '') . ' ' . ($user->employee->last_name ?? '')),
                ] : $this->fallbackEmployee((int) $user->pin),
                'privilege' => $this->privilegeLabel((string) $user->privilege),
                'card' => $user->card_no ?? '',
                'group' => (string) $user->group_id,
                'disabled' => (bool) $user->disabled,
                'sync_status' => $syncStatus,
                'command_summary' => $summary,
                'synced_at' => optional($user->updated_at)->toDateTimeString(),
            ];
        });

        return response()->json([
            'users'        => $users,
            'current_page' => $safePage,
            'last_page'    => $lastPage,
            'total'        => $total,
            'per_page'     => $perPage,
        ]);
    }

    private function filterUsersToLatestDeviceSnapshot(Collection $users): Collection
    {
        if ($users->isEmpty()) {
            return $users;
        }

        $snapshots = $this->latestDeviceUserPinsBySn();
        if (empty($snapshots)) {
            return $users;
        }

        return $users
            ->filter(function ($user) use ($snapshots) {
                $deviceSn = (string) $user->device_sn;
                if (! array_key_exists($deviceSn, $snapshots)) {
                    return true;
                }

                return in_array((int) $user->pin, $snapshots[$deviceSn], true);
            })
            ->values();
    }

    private function dashboardUserCollection(array $knownDeviceSns): Collection
    {
        $users = ZktecoDeviceUser::query()
            ->with('employee:id,emp_id,first_name,last_name')
            ->when(! empty($knownDeviceSns), function ($query) use ($knownDeviceSns) {
                $query->whereIn('device_sn', $knownDeviceSns);
            })
            ->orderBy('updated_at', 'desc')
            ->get()
            ->values();

        return $this->filterUsersToLatestDeviceSnapshot($users);
    }

    private function cachedAccessEvents(): Collection
    {
        $items = Cache::remember('zkteco.dashboard.access-events.v2', now()->addSeconds(10), function () {
            return $this->dedupeAccessEvents(
                $this->extractRtlogEvents($this->accessEventLogs(null, 2000))
            )
                ->filter(fn (array $event) => ($event['event_category'] ?? null) === 'access')
                ->sortByDesc(fn (array $event) => (string) ($event['time'] ?? $event['recorded_at'] ?? ''))
                ->values()
                ->all();
        });

        return collect($items);
    }

    private function filteredAccessEvents(Request $request): Collection
    {
        $events = $this->cachedAccessEvents();
        $range = strtolower(trim((string) $request->query('range', '')));

        if ($range !== '') {
            $since = match ($range) {
                '1h' => now()->subHour(),
                '24h' => now()->subDay(),
                '7d' => now()->subDays(7),
                'today' => now()->startOfDay(),
                default => null,
            };

            if ($since) {
                $sinceText = $since->toDateTimeString();
                $events = $events
                    ->filter(fn (array $event) => (string) ($event['time'] ?? $event['recorded_at'] ?? '') >= $sinceText)
                    ->values();
            }
        }

        if ($request->filled('device_sn')) {
            $deviceSn = trim((string) $request->query('device_sn'));
            $events = $events->filter(fn (array $event) => (string) ($event['device_sn'] ?? '') === $deviceSn)->values();
        }

        if ($request->filled('pin')) {
            $pin = trim((string) $request->query('pin'));
            $events = $events->filter(fn (array $event) => str_contains((string) ($event['pin'] ?? ''), $pin))->values();
        }

        if ($request->filled('direction')) {
            $direction = strtolower(trim((string) $request->query('direction')));
            $events = $events->filter(fn (array $event) => strtolower((string) ($event['in_out'] ?? '')) === $direction)->values();
        }

        if ($request->filled('verify')) {
            $verify = strtolower(trim((string) $request->query('verify')));
            $events = $events->filter(fn (array $event) => strtolower((string) ($event['verify_label'] ?? '')) === $verify)->values();
        }

        if ($request->filled('search')) {
            $needle = strtolower(trim((string) $request->query('search')));
            $events = $events->filter(function (array $event) use ($needle) {
                $employee = $event['employee'] ?? null;
                $haystack = strtolower(implode(' ', array_filter([
                    (string) ($event['time'] ?? ''),
                    (string) ($event['device_sn'] ?? ''),
                    (string) ($event['pin'] ?? ''),
                    (string) ($event['event_label'] ?? ''),
                    (string) ($event['event_category'] ?? ''),
                    (string) ($event['door'] ?? ''),
                    (string) ($event['in_out'] ?? ''),
                    (string) ($event['verify_label'] ?? ''),
                    (string) ($employee['emp_id'] ?? ''),
                    (string) ($employee['name'] ?? ''),
                ])));

                return $needle === '' || str_contains($haystack, $needle);
            })->values();
        }

        $sortBy = (string) $request->query('sort_by', 'time');
        $sortDirection = strtolower((string) $request->query('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowedSorts = ['time', 'device_sn', 'pin', 'event_label', 'door', 'in_out', 'verify_label'];
        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'time';
        }

        return ($sortDirection === 'asc'
            ? $events->sortBy(fn (array $event) => strtolower((string) ($event[$sortBy] ?? '')))
            : $events->sortByDesc(fn (array $event) => strtolower((string) ($event[$sortBy] ?? '')))
        )->values();
    }

    private function sortDashboardUsers(Collection $users, string $sortBy, string $sortDirection): Collection
    {
        $allowedSorts = ['synced_at', 'device_sn', 'pin', 'name', 'privilege'];
        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'synced_at';
        }

        $callback = function ($user) use ($sortBy) {
            return match ($sortBy) {
                'device_sn' => strtolower((string) $user->device_sn),
                'pin' => (int) $user->pin,
                'name' => strtolower(trim((string) (($user->employee?->first_name ?? '') . ' ' . ($user->employee?->last_name ?? ''))) ?: (string) $user->name),
                'privilege' => (int) $user->privilege,
                default => (string) optional($user->updated_at)->toDateTimeString(),
            };
        };

        return ($sortDirection === 'asc' ? $users->sortBy($callback) : $users->sortByDesc($callback))->values();
    }

    private function commandSummaryLookupForUsers(Collection $users): Collection
    {
        if ($users->isEmpty()) {
            return collect();
        }

        $commands = ZktecoDeviceCommand::query()
            ->where(function ($query) use ($users) {
                foreach ($users as $user) {
                    $query->orWhere(function ($inner) use ($user) {
                        $inner
                            ->where('device_sn', (string) $user->device_sn)
                            ->where('pin', (int) $user->pin);
                    });
                }
            })
            ->orderByDesc('id')
            ->get();

        return $commands
            ->groupBy(fn ($command) => (string) $command->device_sn . '|' . (string) $command->pin)
            ->map(fn (Collection $group) => $this->summarizeCommandsForSync($group));
    }

    private function userCommandLookupKey($user): string
    {
        return (string) $user->device_sn . '|' . (string) $user->pin;
    }

    private function emptyCommandSummary(): array
    {
        return [
            'total' => 0,
            'pending' => 0,
            'sent' => 0,
            'acked' => 0,
            'failed' => 0,
        ];
    }

    private function resolveSyncStatus(array $summary): string
    {
        if (($summary['failed'] ?? 0) > 0) {
            return 'failed';
        }

        if (($summary['acked'] ?? 0) === ($summary['total'] ?? 0) && ($summary['total'] ?? 0) > 0) {
            return 'synced';
        }

        if (($summary['sent'] ?? 0) > 0 || ($summary['acked'] ?? 0) > 0) {
            return 'syncing';
        }

        return 'pending';
    }

    private function latestDeviceUserPinsBySn(): array
    {
        return Cache::remember(
            'zkteco.dashboard.latest-user-pins.v1',
            now()->addSeconds((int) config('zkteco.dashboard.snapshot_cache_seconds', 30)),
            function () {
                $knownDeviceSns = $this->knownDashboardDeviceSns();

                $logs = ZktecoRawLog::query()
                    ->where('endpoint', '/iclock/querydata')
                    ->where('method', 'POST')
                    ->whereNotNull('device_sn')
                    ->where('ip', '!=', '127.0.0.1')
                    ->when(! empty($knownDeviceSns), function ($query) use ($knownDeviceSns) {
                        $query->whereIn('device_sn', $knownDeviceSns);
                    })
                    ->orderByDesc('id')
                    ->limit(500)
                    ->get(['device_sn', 'query_params', 'raw_body']);

                $map = [];

                foreach ($logs as $log) {
                    $deviceSn = (string) ($log->device_sn ?? '');
                    if ($deviceSn === '' || array_key_exists($deviceSn, $map)) {
                        continue;
                    }

                    $query = is_array($log->query_params) ? $log->query_params : [];
                    $type = strtolower((string) ($query['type'] ?? ''));
                    $tablename = strtolower((string) ($query['tablename'] ?? ''));
                    if ($type !== 'tabledata' || $tablename !== 'user') {
                        continue;
                    }

                    $packCnt = (int) ($query['packcnt'] ?? 1);
                    $packIdx = (int) ($query['packidx'] ?? 1);
                    if ($packCnt > 1 && $packIdx !== $packCnt) {
                        continue;
                    }

                    $expectedCount = isset($query['count']) && is_numeric($query['count'])
                        ? (int) $query['count']
                        : null;

                    if ($expectedCount === 0) {
                        $map[$deviceSn] = [];
                        continue;
                    }

                    $rows = $this->parseUserTabledata((string) $log->raw_body);
                    $pins = collect($rows)
                        ->map(fn ($row) => isset($row['pin']) ? (int) $row['pin'] : 0)
                        ->filter(fn ($pin) => $pin > 0)
                        ->unique()
                        ->values()
                        ->all();

                    if (empty($pins) && $expectedCount !== null && $expectedCount > 0) {
                        continue;
                    }

                    $map[$deviceSn] = $pins;
                }

                return $map;
            }
        );
    }

    private function knownDashboardDeviceSns(): array
    {
        return Cache::remember(
            'zkteco.dashboard.known-device-sns.v1',
            now()->addSeconds((int) config('zkteco.dashboard.snapshot_cache_seconds', 30)),
            fn () => ZktecoRawLog::query()
                ->whereNotNull('device_sn')
                ->where('device_sn', '!=', '')
                ->where('ip', '!=', '127.0.0.1')
                ->distinct()
                ->pluck('device_sn')
                ->filter(fn ($value) => is_string($value) && trim($value) !== '')
                ->values()
                ->all()
        );
    }

    private function dashboardDevices(): array
    {
        $latestPerDevice = ZktecoRawLog::query()
            ->selectRaw('device_sn, max(id) as latest_id')
            ->whereNotNull('device_sn')
            ->where('device_sn', '!=', '')
            ->where('ip', '!=', '127.0.0.1')
            ->groupBy('device_sn');

        return ZktecoRawLog::query()
            ->joinSub($latestPerDevice, 'latest_device_logs', function ($join) {
                $join->on('zkteco_raw_logs.id', '=', 'latest_device_logs.latest_id');
            })
            ->orderBy('zkteco_raw_logs.device_sn')
            ->get([
                'zkteco_raw_logs.device_sn',
                'zkteco_raw_logs.ip',
                'zkteco_raw_logs.created_at',
            ])
            ->map(function (ZktecoRawLog $log) {
                $lastSeen = $log->created_at;

                return [
                    'sn' => $log->device_sn,
                    'ip' => $log->ip,
                    'last_seen' => $lastSeen,
                    'is_online' => $lastSeen && Carbon::parse($lastSeen)->gt(now()->subMinutes(2)),
                ];
            })
            ->values()
            ->all();
    }

    private function accessEventLogs(?Carbon $since = null, int $limitPerSource = 500): Collection
    {
        $knownDeviceSns = $this->knownDashboardDeviceSns();

        $rtlogLogs = ZktecoRawLog::query()
            ->where('endpoint', '/iclock/cdata')
            ->where('method', 'POST')
            ->where('ip', '!=', '127.0.0.1')
            ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(query_params, '$.table')) = 'rtlog'")
            ->when($since, fn ($query) => $query->where('created_at', '>=', $since))
            ->when(! empty($knownDeviceSns), function ($query) use ($knownDeviceSns) {
                $query->whereIn('device_sn', $knownDeviceSns);
            })
            ->orderByDesc('id')
            ->limit($limitPerSource)
            ->get(['id', 'device_sn', 'ip', 'raw_body', 'created_at', 'query_params']);

        $querydataCandidates = ZktecoRawLog::query()
            ->where('endpoint', '/iclock/querydata')
            ->where('method', 'POST')
            ->where('ip', '!=', '127.0.0.1')
            ->when($since, fn ($query) => $query->where('created_at', '>=', $since))
            ->when(! empty($knownDeviceSns), function ($query) use ($knownDeviceSns) {
                $query->whereIn('device_sn', $knownDeviceSns);
            })
            ->orderByDesc('id')
            ->limit($limitPerSource)
            ->get(['id', 'device_sn', 'ip', 'raw_body', 'created_at', 'query_params']);

        $transactionCmdIds = $this->transactionQueryCommandIds($querydataCandidates);

        $transactionLogs = $querydataCandidates
            ->filter(fn (ZktecoRawLog $log) => $this->isTransactionQueryLog($log, $transactionCmdIds))
            ->values();

        return $rtlogLogs
            ->concat($transactionLogs)
            ->sortByDesc('id')
            ->values();
    }

    /**
     * API: Raw logs browser with pagination.
     */
    public function rawLogs(Request $request)
    {
        $page = max(1, (int) $request->query('page', 1));
        $perPage = min(max((int) ($request->query('per_page', 25)), 1), 100);
        $includePayload = $request->boolean('include_payload', false);
        $endpoint = $request->query('endpoint');
        $method = $request->query('method');
        $sn = $request->query('sn');
        $sortBy = (string) $request->query('sort_by', 'id');
        $sortDirection = strtolower((string) $request->query('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';

        $query = ZktecoRawLog::query();

        if ($endpoint) {
            $query->where('endpoint', $endpoint);
        }
        if ($method) {
            $query->where('method', strtoupper($method));
        }
        if ($sn) {
            $query->where('device_sn', $sn);
        }
        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $query->where(function ($builder) use ($search) {
                $builder
                    ->where('device_sn', 'like', "%{$search}%")
                    ->orWhere('endpoint', 'like', "%{$search}%")
                    ->orWhere('ip', 'like', "%{$search}%")
                    ->orWhere('raw_body', 'like', "%{$search}%");
            });
        }

        $allowedSorts = ['id', 'created_at', 'device_sn', 'endpoint', 'method'];
        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'id';
        }

        $query->orderBy($sortBy, $sortDirection);

        $paginated = $query->paginate($perPage, ['*'], 'page', $page);

        $paginated->setCollection(
            $paginated->getCollection()->map(function (ZktecoRawLog $log) use ($includePayload) {
                $table = strtolower((string) data_get($log->query_params, 'table', data_get($log->query_params, 'type', '')));
                $tableName = strtolower((string) data_get($log->query_params, 'tablename', ''));
                $rawBody = (string) ($log->raw_body ?? '');

                return [
                    'id' => $log->id,
                    'device_sn' => $log->device_sn,
                    'endpoint' => $log->endpoint,
                    'method' => $log->method,
                    'ip' => $log->ip,
                    'user_agent' => $includePayload ? $log->user_agent : null,
                    'content_type' => $includePayload ? $log->content_type : null,
                    'query_params' => $includePayload ? $log->query_params : null,
                    'form_params' => $includePayload ? $log->form_params : null,
                    'headers' => $includePayload ? $log->headers : null,
                    'raw_body' => $includePayload ? $rawBody : null,
                    'raw_body_preview' => mb_substr($rawBody, 0, 160),
                    'raw_body_length' => mb_strlen($rawBody),
                    'created_at' => optional($log->created_at)->toIso8601String(),
                    'updated_at' => optional($log->updated_at)->toIso8601String(),
                    'traffic_type' => $this->rawLogTrafficType($log->endpoint, $log->method, $table, $tableName),
                    'traffic_label' => $this->rawLogTrafficLabel($log->endpoint, $log->method, $table, $tableName),
                    'query_table' => $table !== '' ? $table : null,
                    'query_tablename' => $tableName !== '' ? $tableName : null,
                ];
            })
        );

        return response()->json($paginated);
    }

    private function rawLogTrafficType(string $endpoint, string $method, string $table, string $tableName): string
    {
        $endpoint = strtolower($endpoint);
        $method = strtoupper($method);

        if ($endpoint === '/iclock/cdata' && $table === 'rtlog') {
            return 'access_event';
        }

        if ($endpoint === '/iclock/cdata' && $table === 'rtstate') {
            return 'device_status';
        }

        if ($table === 'tabledata' && $tableName === 'user') {
            return 'user_sync';
        }

        if ($endpoint === '/iclock/querydata' && $tableName === 'transaction') {
            return 'transaction_snapshot';
        }

        if ($endpoint === '/iclock/getrequest' || ($endpoint === '/iclock/service/control' && $method === 'GET')) {
            return 'command_poll';
        }

        if ($endpoint === '/iclock/devicecmd' || ($endpoint === '/iclock/service/control' && $method === 'POST')) {
            return 'command_result';
        }

        if ($endpoint === '/iclock/ping') {
            return 'heartbeat';
        }

        return 'other';
    }

    private function rawLogTrafficLabel(string $endpoint, string $method, string $table, string $tableName): string
    {
        return match ($this->rawLogTrafficType($endpoint, $method, $table, $tableName)) {
            'access_event' => 'Access event upload',
            'device_status' => 'Device status upload',
            'user_sync' => 'User sync upload',
            'transaction_snapshot' => 'Transaction snapshot',
            'command_poll' => 'Command poll',
            'command_result' => 'Command result',
            'heartbeat' => 'Heartbeat',
            default => 'Other traffic',
        };
    }

    /**
     * API: Activity timeline — recent hits over time.
     */
    public function timeline(Request $request)
    {
        $hours = min((int) ($request->query('hours', 24)), 168);
        $since = now()->subHours($hours);

        $data = ZktecoRawLog::where('created_at', '>=', $since)
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m-%d %H:00:00') as hour, endpoint, count(*) as cnt")
            ->groupBy('hour', 'endpoint')
            ->orderBy('hour')
            ->get();

        return response()->json(['timeline' => $data]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Parsers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Parse an rtlog POST body into structured event data.
     */
    private function parseRtlog(ZktecoRawLog $log, string $line, int $lineIndex = 0): ?array
    {
        $fields = $this->parseDeviceEventFields($line);
        if (empty($fields)) return null;

        $eventCode = (int) ($fields['event'] ?? 0);
        $verifyType = (int) ($fields['verifytype'] ?? 0);
        $pin = isset($fields['pin']) ? (int) $fields['pin'] : 0;

        return [
            'id' => $log->id . ':' . $lineIndex,
            'device_sn' => $log->device_sn,
            'time' => $fields['time'] ?? $log->created_at->toDateTimeString(),
            'pin' => $pin > 0 ? (string) $pin : '0',
            'employee' => $this->fallbackEmployee($pin),
            'card_no' => $fields['cardno'] ?? '',
            'event_code' => $eventCode,
            'event_label' => $this->eventLabel($eventCode),
            'event_category' => $this->eventCategory($eventCode),
            'door' => $fields['eventaddr'] ?? '1',
            'in_out' => $this->inOutLabel((int) ($fields['inoutstatus'] ?? 0)),
            'verify_type' => $verifyType,
            'verify_label' => $this->verifyLabel($verifyType),
            'index' => $fields['index'] ?? '',
            'mask_flag' => $fields['maskflag'] ?? '0',
            'temperature' => $fields['temperature'] ?? '0',
            'recorded_at' => $log->created_at->toDateTimeString(),
        ];
    }

    private function extractRtlogEvents(Collection $logs): Collection
    {
        return $logs
            ->flatMap(function (ZktecoRawLog $log) {
                $body = trim((string) $log->raw_body);
                if ($body === '') {
                    return [];
                }

                $lines = preg_split('/\r?\n/', $body) ?: [];

                return collect($lines)
                    ->map(fn ($line) => trim((string) $line))
                    ->filter(fn ($line) => $line !== '')
                    ->values()
                    ->map(fn ($line, $index) => $this->parseRtlog($log, $line, $index))
                    ->filter();
            })
            ->values();
    }

    private function dedupeAccessEvents(Collection $events): Collection
    {
        return $events
            ->unique(function (array $event) {
                return implode('|', [
                    (string) ($event['device_sn'] ?? ''),
                    (string) ($event['time'] ?? ''),
                    (string) ($event['pin'] ?? ''),
                    (string) ($event['event_code'] ?? ''),
                    (string) ($event['verify_type'] ?? ''),
                    (string) ($event['index'] ?? ''),
                ]);
            })
            ->values();
    }

    private function transactionQueryCommandIds(Collection $logs): array
    {
        $cmdIds = $logs
            ->map(function (ZktecoRawLog $log) {
                $params = is_array($log->query_params) ? $log->query_params : [];
                return isset($params['cmdid']) && is_numeric($params['cmdid'])
                    ? (int) $params['cmdid']
                    : null;
            })
            ->filter(fn ($cmdId) => is_int($cmdId) && $cmdId > 0)
            ->unique()
            ->values();

        if ($cmdIds->isEmpty()) {
            return [];
        }

        return ZktecoDeviceCommand::query()
            ->whereIn('cmd_id', $cmdIds->all())
            ->where('command_template', 'like', '%DATA QUERY tablename=transaction%')
            ->pluck('cmd_id')
            ->map(fn ($cmdId) => (int) $cmdId)
            ->values()
            ->all();
    }

    private function isTransactionQueryLog(ZktecoRawLog $log, array $transactionCmdIds): bool
    {
        $params = is_array($log->query_params) ? $log->query_params : [];
        $type = strtolower((string) ($params['type'] ?? ''));
        $tablename = strtolower((string) ($params['tablename'] ?? ''));

        if ($tablename === 'transaction') {
            return true;
        }

        if ($type === 'tabledata' && $tablename === 'transaction') {
            return true;
        }

        $cmdId = isset($params['cmdid']) && is_numeric($params['cmdid'])
            ? (int) $params['cmdid']
            : 0;

        return $cmdId > 0 && in_array($cmdId, $transactionCmdIds, true);
    }

    private function fallbackEmployee(int $pin): ?array
    {
        if ($pin <= 0) {
            return null;
        }

        $employee = Employee::query()->find($pin, ['id', 'emp_id', 'first_name', 'last_name']);
        if (! $employee) {
            return null;
        }

        return [
            'id' => $employee->id,
            'emp_id' => $employee->emp_id,
            'name' => trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? '')),
        ];
    }

    /**
     * Parse an rtstate POST body.
     */
    private function parseRtstate(ZktecoRawLog $log): ?array
    {
        $body = $log->raw_body ?? '';
        if (empty($body)) return null;

        // rtstate can have multiple status lines
        $lines = preg_split('/\r?\n/', trim($body));
        $entries = [];

        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line)) continue;
            $fields = $this->parseTabFields($line);
            if (!empty($fields)) {
                $entries[] = [
                    'time' => $fields['time'] ?? '',
                    'sensor' => $fields['sensor'] ?? '',
                    'relay' => $fields['relay'] ?? '',
                    'alarm' => $fields['alarm'] ?? '',
                    'door' => $fields['door'] ?? '',
                ];
            }
        }

        if (empty($entries)) return null;

        return [
            'id' => $log->id,
            'device_sn' => $log->device_sn,
            'recorded_at' => $log->created_at->toDateTimeString(),
            'entries' => $entries,
        ];
    }

    /**
     * Parse tab-separated key=value body into associative array (first line only).
     */
    private function parseTabFields(string $body): array
    {
        // Body is tab-separated key=value pairs, e.g.:
        // time=2026-02-23 14:13:48\tpin=0\tcardno=0\t...
        $first = strtok(trim($body), "\r\n");
        $parts = preg_split('/\t+/', $first);
        $fields = [];

        foreach ($parts as $part) {
            $part = trim($part);
            if (str_contains($part, '=')) {
                [$key, $val] = explode('=', $part, 2);
                $fields[strtolower(trim($key))] = trim($val);
            }
        }

        return $fields;
    }

    private function parseDeviceEventFields(string $line): array
    {
        $normalizedLine = preg_replace('/^transaction\s+/i', '', trim($line));
        $fields = $this->parseTabFields($normalizedLine);

        if (empty($fields) || isset($fields['time'])) {
            return $fields;
        }

        $timeSecond = trim((string) ($fields['time_second'] ?? ''));
        if ($timeSecond === '' || ! is_numeric($timeSecond)) {
            return $fields;
        }

        $eventTime = Carbon::create(1999, 7, 7, 0, 0, 0)->addSeconds((int) $timeSecond);

        return array_merge($fields, [
            'time' => $eventTime->format('Y-m-d H:i:s'),
            'event' => $fields['event'] ?? $fields['eventtype'] ?? null,
            'verifytype' => $fields['verifytype'] ?? $fields['verified'] ?? null,
            'inoutstatus' => $fields['inoutstatus'] ?? $fields['inoutstate'] ?? null,
            'eventaddr' => $fields['eventaddr'] ?? $fields['doorid'] ?? null,
            'index' => $fields['index'] ?? null,
        ]);
    }

    /**
     * Parse tab-separated multi-row upload (tabledata).
     */
    private function parseTabSeparated(string $body): array
    {
        $lines = preg_split('/\r?\n/', trim($body));
        $rows = [];

        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line)) continue;

            $parts = preg_split('/\t+/', $line);
            $row = [];
            foreach ($parts as $part) {
                if (str_contains($part, '=')) {
                    [$key, $val] = explode('=', $part, 2);
                    $row[trim($key)] = trim($val);
                }
            }
            if (!empty($row)) {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    /**
     * Parse user tabledata body.
     * Format: "user uid=1\tcardno=\tpin=1\t...user uid=2\tcardno=\tpin=120\t..."
     * Each user record starts with the word "user" followed by tab-separated key=value pairs.
     */
    private function parseUserTabledata(string $body): array
    {
        // Split on "user " prefix to get individual user records
        // The body may have multiple "user uid=..." blocks concatenated
        $segments = preg_split('/(?=user\s+uid=)/i', $body);
        $users = [];

        foreach ($segments as $segment) {
            $segment = trim($segment);
            if (empty($segment)) continue;

            // Remove leading "user " prefix if present
            $segment = preg_replace('/^user\s+/i', '', $segment);

            $parts = preg_split('/\t+/', $segment);
            $row = [];
            foreach ($parts as $part) {
                $part = trim($part);
                if (str_contains($part, '=')) {
                    [$key, $val] = explode('=', $part, 2);
                    $row[strtolower(trim($key))] = trim($val);
                }
            }

            if (!empty($row) && isset($row['pin'])) {
                $users[] = $row;
            }
        }

        return $users;
    }

    // ─────────────────────────────────────────────────────────────────────────
    //  Label helpers
    // ─────────────────────────────────────────────────────────────────────────

    private function eventLabel(int $code): string
    {
        return match ($code) {
            0 => 'Normal Punch Open',
            1 => 'Punch During Normal Open Period',
            2 => 'First Card Normal Open',
            3 => 'Multi-Card Open',
            4 => 'Emergency Password Open',
            5 => 'Door Open During Normal Open Period',
            6 => 'Linkage Event Triggered',
            7 => 'Cancel Alarm',
            8 => 'Remote Open',
            9 => 'Remote Close',
            10 => 'Disable Intraday Normal Open',
            11 => 'Enable Intraday Normal Open',
            20 => 'Auxiliary Input Disconnect',
            21 => 'Auxiliary Input Short Circuit',
            23 => 'Press Fingerprint Open',
            24 => 'Multi-Card Open (Fingerprint)',
            25 => 'Press Fingerprint During Normal Open',
            26 => 'Card + Fingerprint Open',
            27 => 'Last Card Close',
            28 => 'First Card Normal Open (Fingerprint)',
            29 => 'First Card Normal Open (Card)',
            30 => 'Normal Open Period Door Close',
            31 => 'Door Close During Normal Open Period',
            32 => 'Fingerprint + Password Open',
            33 => 'Multi-Card + Fingerprint Open',
            34 => 'Remote Normal Open',
            50 => 'Threat Alarm',
            51 => 'Entry Keypad Tamper Alarm',
            52 => 'Host Unit Tamper Alarm',
            53 => 'Verify Failed Alarm',
            54 => 'Forced Lock Alarm',
            55 => 'Anti-Passback Alarm',
            56 => 'Inter-Lock Timeout',
            57 => 'Misused Alarm',
            100 => 'Door Open',
            101 => 'Door Close',
            102 => 'Door Close (Timeout)',
            103 => 'Door Forced Open',
            104 => 'Door Held Too Long',
            200 => 'Normal Open Time Start',
            201 => 'Normal Open Time End',
            202 => 'Normal Open Mode Alarm',
            203 => 'Normal Open Resume',
            204 => 'Disable Intraday Normal Open',
            205 => 'Enable Intraday Normal Open',
            206 => 'Door Opened Correctly',
            220 => 'Auxiliary Output Open',
            221 => 'Auxiliary Output Close',
            default => "Unknown ({$code})",
        };
    }

    private function eventCategory(int $code): string
    {
        if ($code >= 0 && $code <= 49) return 'access';
        if ($code >= 50 && $code <= 99) return 'alarm';
        if ($code >= 100 && $code <= 199) return 'door';
        if ($code >= 200 && $code <= 255) return 'system';
        return 'other';
    }

    private function verifyLabel(int $type): string
    {
        return match ($type) {
            0 => 'Password',
            1 => 'Fingerprint',
            2 => 'Card',
            3, 4, 5 => 'Multi-Factor',
            6, 7, 8, 9 => 'Other',
            15 => 'Face',
            200 => 'System/Auto',
            default => "Type {$type}",
        };
    }

    private function inOutLabel(int $status): string
    {
        return match ($status) {
            0 => 'Entry',
            1 => 'Exit',
            2 => 'N/A',
            default => "Unknown ({$status})",
        };
    }

    private function privilegeLabel(string $pri): string
    {
        return match ((int) $pri) {
            0 => 'User',
            2 => 'Enroller',
            6 => 'Admin',
            14 => 'Super Admin',
            default => "Level {$pri}",
        };
    }

    private function summarizeCommandsForSync(Collection $commands): array
    {
        $summary = [
            'total' => 0,
            'pending' => 0,
            'sent' => 0,
            'acked' => 0,
            'failed' => 0,
        ];

        if ($commands->isEmpty()) {
            return $summary;
        }

        $logicalGroups = $commands
            ->sortByDesc('id')
            ->groupBy(function ($command) {
                return $this->logicalCommandKey((string) $command->command_template);
            })
            ->map(fn ($group) => $group->first());

        foreach ($logicalGroups as $command) {
            $logicalKey = $this->logicalCommandKey((string) $command->command_template);
            if (! in_array($logicalKey, ['user_sync', 'face_push', 'fingerprint_push'], true)) {
                continue;
            }

            $summary['total']++;

            $status = (string) $command->status;

            if ($status === 'acked') {
                $summary['acked']++;
                continue;
            }
            if ($status === 'sent') {
                $summary['sent']++;
                continue;
            }
            if ($status === 'pending') {
                $summary['pending']++;
                continue;
            }
            if ($status === 'failed') {
                $summary['failed']++;
            }
        }

        return $summary;
    }

    private function logicalCommandKey(string $template): string
    {
        $body = preg_replace('/^C:\{CMDID\}:/', '', $template);

        if (str_contains($body, 'DATA UPDATE user')) {
            return 'user_sync';
        }
        if (str_contains($body, 'DATA UPDATE biophoto')) {
            return 'face_push';
        }
        if (str_contains($body, 'DATA UPDATE biodata')) {
            return 'fingerprint_push';
        }
        if (
            str_contains($body, 'DATA DELETE tablename=user')
            || str_contains($body, 'DATA DELETE user')
            || str_contains($body, 'DELETE USER')
            || str_contains($body, 'DeleteUser')
        ) {
            return 'user_delete';
        }
        if (str_contains($body, 'DATA QUERY tablename=user')) {
            return 'user_query';
        }
        if (str_contains($body, 'DATA QUERY tablename=transaction')) {
            return 'transaction_query';
        }

        return trim((string) $body);
    }

}
