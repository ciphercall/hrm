<?php

namespace App\Pcns;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * HRM event catalog for PCNS.
 *
 * Every event_key and route_key is prefixed with config('pcns.app') (`hrm` in
 * the office instance, `hrm_demo` in the generalized one). Permissions are
 * global names without a prefix. The catalog is the single source of truth for
 * the migration (permissions + disabled default rules), the Hub schema sync and
 * the rule editor metadata.
 */
final class Events
{
    public static function app(): string
    {
        return (string) (config('pcns.app') ?: 'hrm');
    }

    public static function routes(): array
    {
        $app = self::app();

        return [
            $app.'.leave.view' => ['url_pattern' => '/leave-details/{id}', 'label' => 'Leave request'],
            $app.'.employee.view' => ['url_pattern' => '/employee-details/{id}', 'label' => 'Employee'],
            $app.'.payroll.view' => ['url_pattern' => '/payroll-details/{id}', 'label' => 'Payroll'],
        ];
    }

    public static function routeKeys(): array
    {
        return array_keys(self::routes());
    }

    public static function all(): array
    {
        $app = self::app();
        $leave = [
            '{id}', '{employee_name}', '{emp_code}', '{leave_type}',
            '{start_date}', '{end_date}', '{days}',
        ];
        $employee = ['{id}', '{employee_name}', '{emp_code}'];
        $document = array_merge($employee, ['{doc_type}', '{doc_no}', '{expiry_date}', '{days_remaining}']);
        $probation = array_merge($employee, ['{joining_date}', '{probation_end}', '{days_remaining}']);
        $payroll = ['{id}', '{employee_name}', '{emp_code}', '{month}', '{net_pay}'];
        $base = fn (string $permission, array $opts = []) => $opts + [
            'schema_version' => 1,
            'default_priority' => 'normal',
            'mandatory' => false,
            'permission' => $permission,
            'condition_fields' => [],
            'recipient_kinds' => ['role', 'user', 'requester', 'approver'],
            'reminder_allowed' => false,
            'escalate_event' => null,
            'approver_permission' => null,
            'record_status' => null,
        ];

        return [
            $app.'.leave.submitted' => $base('leave.submitted.notify', [
                'label' => 'Leave request submitted',
                'record_type' => 'leave',
                'route_key' => $app.'.leave.view',
                'placeholders' => $leave,
                'recipient_kinds' => ['supervisor', 'role', 'user', 'requester', 'approver'],
                'reminder_allowed' => true,
                'approver_permission' => 'leave.approved.notify',
                'record_status' => 'pending',
            ]),
            $app.'.leave.approved' => $base('leave.approved.notify', [
                'label' => 'Leave request approved',
                'record_type' => 'leave',
                'route_key' => $app.'.leave.view',
                'placeholders' => $leave,
                'approver_permission' => 'leave.submitted.notify',
                'record_status' => 'approved',
            ]),
            $app.'.leave.rejected' => $base('leave.rejected.notify', [
                'label' => 'Leave request rejected',
                'record_type' => 'leave',
                'route_key' => $app.'.leave.view',
                'placeholders' => $leave,
                'approver_permission' => 'leave.approved.notify',
                'record_status' => ['declined', 'rejected'],
            ]),
            $app.'.employee.document_expiring' => $base('employee.document_expiring.notify', [
                'label' => 'Employee document expiring',
                'record_type' => 'employee',
                'route_key' => $app.'.employee.view',
                'default_priority' => 'high',
                'placeholders' => $document,
                'approver_permission' => 'employee.document_expiring.notify',
            ]),
            $app.'.payroll.approved' => $base('payroll.approved.notify', [
                'label' => 'Payroll approved',
                'record_type' => 'payroll',
                'route_key' => $app.'.payroll.view',
                'placeholders' => $payroll,
                'approver_permission' => 'payroll.approved.notify',
                'record_status' => 'approved',
            ]),
            $app.'.probation.ending' => $base('probation.ending.notify', [
                'label' => 'Probation ending',
                'record_type' => 'employee',
                'route_key' => $app.'.employee.view',
                'placeholders' => $probation,
                'approver_permission' => 'probation.ending.notify',
            ]),
        ];
    }

    public static function get(string $key): ?array
    {
        return self::all()[$key] ?? null;
    }

    public static function meta(): array
    {
        $out = [];
        foreach (self::all() as $key => $def) {
            $out[] = [
                'event_key' => $key,
                'label' => $def['label'],
                'default_priority' => $def['default_priority'],
                'placeholders' => $def['placeholders'],
                'condition_fields' => $def['condition_fields'],
                'recipient_kinds' => $def['recipient_kinds'],
                'reminder_allowed' => $def['reminder_allowed'],
                'record_type' => $def['record_type'],
                'route_key' => $def['route_key'],
            ];
        }

        return $out;
    }

    public static function routeRecord(string $routeKey, $id): ?object
    {
        $app = self::app();
        if ($routeKey === $app.'.leave.view') {
            return self::leave($id);
        }
        if ($routeKey === $app.'.employee.view') {
            return self::employee($id);
        }
        if ($routeKey === $app.'.payroll.view') {
            return self::payroll($id);
        }

        return null;
    }

    public static function eventRecord(string $eventKey, $id): ?object
    {
        $def = self::get($eventKey);

        return $def ? self::routeRecord($def['route_key'], $id) : null;
    }

    /** Adds employee identity, company and sector to a raw record row. */
    private static function decorate(object $row, $employeeId, ?object $facility = null): object
    {
        $employeeId = $employeeId !== null ? (int) $employeeId : null;
        $employee = $employeeId
            ? DB::table('employees')->where('id', $employeeId)->first(['id', 'emp_id', 'first_name', 'last_name'])
            : null;
        if (! $facility && $employeeId && Schema::hasTable('employee_facilities')) {
            $facility = DB::table('employee_facilities')
                ->where('employeeId', $employeeId)
                ->whereNull('deleted_at')
                ->orderByDesc('id')
                ->first();
        }
        $name = trim(((string) ($employee->first_name ?? '')).' '.((string) ($employee->last_name ?? '')));
        $row->employee_id = $employeeId;
        $row->employee_name = $name !== '' ? $name : ('Employee '.$employeeId);
        $row->emp_code = (string) ($employee->emp_id ?? '');
        $row->company_id = $facility->companyId ?? null;
        $row->sector_id = $row->sector_id ?? ($facility->sectorId ?? null);

        return $row;
    }

    public static function leave($id): ?object
    {
        $row = DB::table('leaves')->where('id', $id)->whereNull('deleted_at')->first([
            'id',
            'employeeId as employee_id',
            'leaveTypeId as leave_type_id',
            'startDate as start_date',
            'endDate as end_date',
            'status',
            'crBy as cr_by',
            'appBy as app_by',
            'created_at',
        ]);
        if (! $row) {
            return null;
        }
        $row->leave_type = (string) (DB::table('leave_types')->where('id', $row->leave_type_id)->value('lName') ?: 'Leave');
        $row->days = '';
        if ($row->start_date && $row->end_date) {
            $row->days = (string) ((int) Carbon::parse($row->start_date)->startOfDay()
                ->diffInDays(Carbon::parse($row->end_date)->startOfDay()) + 1);
        }

        return self::decorate($row, $row->employee_id);
    }

    public static function employee($id): ?object
    {
        $row = DB::table('employees')->where('id', $id)->whereNull('deleted_at')->first([
            'id',
            'emp_id',
            'first_name',
            'last_name',
            'status',
            'doj',
            'crBy as cr_by',
            'created_at',
        ]);
        if (! $row) {
            return null;
        }

        return self::decorate($row, $row->id);
    }

    public static function payroll($id): ?object
    {
        $row = DB::table('payrolls')->where('id', $id)->whereNull('deleted_at')->first([
            'id',
            'employeeId as employee_id',
            'sectorId as sector_id',
            'month',
            'status',
            'crBy as cr_by',
            'appBy as app_by',
            'netPay as net_pay',
            'created_at',
        ]);
        if (! $row) {
            return null;
        }
        $row->net_pay = number_format((float) ($row->net_pay ?? 0), 2, '.', '');

        return self::decorate($row, $row->employee_id);
    }

    public static function companyRef(object $record): string
    {
        if (! empty($record->company_id)) {
            return (string) $record->company_id;
        }
        if (! empty($record->employee_id) && Schema::hasTable('employee_facilities')) {
            $companyId = DB::table('employee_facilities')
                ->where('employeeId', $record->employee_id)
                ->whereNull('deleted_at')
                ->orderByDesc('id')
                ->value('companyId');
            if ($companyId) {
                return (string) $companyId;
            }
        }

        return Access::DEFAULT_COMPANY;
    }

    public static function matches(string $eventKey, object $record, array $conditions): bool
    {
        $def = self::get($eventKey);
        if (! $def) {
            return false;
        }
        foreach (($def['condition_fields'] ?? []) as $key => $meta) {
            $threshold = $conditions[$key] ?? null;
            if ($threshold === null || $threshold === '') {
                continue;
            }
            $field = $meta['record_field'] ?? null;
            if ($field && (float) ($record->$field ?? 0) < (float) $threshold) {
                return false;
            }
        }

        return true;
    }

    public static function statusMatches(string $eventKey, object $record): bool
    {
        $def = self::get($eventKey);
        $expected = $def['record_status'] ?? null;
        if ($expected === null) {
            return true;
        }
        $status = strtolower((string) ($record->status ?? ''));

        return in_array($status, (array) $expected, true);
    }

    public static function placeholderValues(object $record): array
    {
        return [
            '{id}' => (string) ($record->id ?? ''),
            '{employee_name}' => (string) ($record->employee_name ?? ''),
            '{emp_code}' => (string) ($record->emp_code ?? ''),
            '{leave_type}' => (string) ($record->leave_type ?? ''),
            '{start_date}' => (string) ($record->start_date ?? ''),
            '{end_date}' => (string) ($record->end_date ?? ''),
            '{days}' => (string) ($record->days ?? ''),
            '{doc_type}' => (string) ($record->doc_type ?? ''),
            '{doc_no}' => (string) ($record->doc_no ?? ''),
            '{expiry_date}' => (string) ($record->expiry_date ?? ''),
            '{joining_date}' => (string) ($record->joining_date ?? ''),
            '{probation_end}' => (string) ($record->probation_end ?? ''),
            '{days_remaining}' => (string) ($record->days_remaining ?? ''),
            '{month}' => (string) ($record->month ?? ''),
            '{net_pay}' => (string) ($record->net_pay ?? ''),
        ];
    }

    /**
     * Active reporting-supervisor employee ids of an employee, from the
     * attendance supervisor assignments (leaderEmployeeId).
     */
    public static function supervisorEmployeeIds($employeeId): array
    {
        if (! $employeeId || ! Schema::hasTable('attendance_supervisor_assignments')) {
            return [];
        }
        $today = now()->toDateString();

        return DB::table('attendance_supervisor_assignments')
            ->where('subordinateEmployeeId', $employeeId)
            ->where('status', 'active')
            ->whereNull('deleted_at')
            ->whereDate('effectiveFrom', '<=', $today)
            ->where(function ($q) use ($today) {
                $q->whereNull('effectiveTo')->orWhereDate('effectiveTo', '>=', $today);
            })
            ->pluck('leaderEmployeeId')
            ->map(fn ($id) => (string) $id)
            ->unique()
            ->values()
            ->all();
    }

    public static function reminderCandidates(string $eventKey): iterable
    {
        if ($eventKey === self::app().'.leave.submitted') {
            return DB::table('leaves')
                ->whereNull('deleted_at')
                ->where('status', 'pending')
                ->select('id')
                ->orderBy('id')
                ->cursor();
        }

        return [];
    }

    /**
     * Detector scan for the two date-driven events. Every emit runs inside its
     * own transaction; dedupe suffixes keep repeated scans idempotent.
     */
    public static function scan(): void
    {
        $app = self::app();
        $emit = function (string $eventKey, $record, array $context = []) {
            if (! $record) {
                return;
            }
            DB::transaction(function () use ($eventKey, $record, $context) {
                Outbox::emit($eventKey, $record, $context);
            });
        };

        if (Schema::hasTable('new_employee_documents') && Schema::hasTable('employees')) {
            $window = max(1, (int) config('pcns.document_window_days', 30));
            $docs = DB::table('new_employee_documents')
                ->whereNull('deleted_at')
                ->whereNotNull('employeeId')
                ->whereNotNull('expiryDate')
                ->whereDate('expiryDate', '<=', now()->addDays($window)->toDateString())
                ->orderBy('id')
                ->get(['id', 'employeeId', 'docType', 'docNo', 'expiryDate']);
            foreach ($docs as $doc) {
                $expiry = Carbon::parse($doc->expiryDate)->startOfDay();
                $days = (int) now()->startOfDay()->diffInDays($expiry, false);
                if ($days > $window) {
                    continue;
                }
                $record = self::employee($doc->employeeId);
                if (! $record) {
                    continue;
                }
                $record->doc_type = (string) ($doc->docType ?? 'document');
                $record->doc_no = (string) ($doc->docNo ?? '');
                $record->expiry_date = $expiry->toDateString();
                $record->days_remaining = (string) $days;
                $emit($app.'.employee.document_expiring', $record, [
                    'dedupe_suffix' => 'expiry:'.$doc->id.':'.$expiry->toDateString(),
                ]);
            }
        }

        if (Schema::hasTable('employee_facilities') && Schema::hasTable('employees')) {
            $window = max(1, (int) config('pcns.probation_window_days', 30));
            $rows = DB::table('employee_facilities as f')
                ->join('employees as e', 'e.id', '=', 'f.employeeId')
                ->whereNull('f.deleted_at')
                ->whereNull('e.deleted_at')
                ->whereNotNull('f.jDate')
                ->whereNotNull('f.probationPeriod')
                ->where('f.probationPeriod', '!=', '')
                ->where(function ($q) {
                    $q->whereNull('f.status')->orWhereNotIn('f.status', ['inactive', 'terminated']);
                })
                ->where(function ($q) {
                    $q->whereNull('e.status')->orWhere('e.status', '!=', 'terminated');
                })
                ->orderBy('f.id')
                ->get(['f.id as facility_id', 'f.employeeId as employee_id', 'f.jDate', 'f.probationPeriod']);
            foreach ($rows as $row) {
                $months = (int) filter_var((string) $row->probationPeriod, FILTER_SANITIZE_NUMBER_INT);
                if ($months <= 0) {
                    continue;
                }
                $end = Carbon::parse($row->jDate)->startOfDay()->addMonths($months);
                $days = (int) now()->startOfDay()->diffInDays($end, false);
                if ($days > $window || $days < -7) {
                    continue;
                }
                $record = self::employee($row->employee_id);
                if (! $record) {
                    continue;
                }
                $record->joining_date = Carbon::parse($row->jDate)->toDateString();
                $record->probation_end = $end->toDateString();
                $record->days_remaining = (string) $days;
                $emit($app.'.probation.ending', $record, [
                    'dedupe_suffix' => 'probation:'.$end->toDateString(),
                ]);
            }
        }
    }

    /**
     * Default rules seeded by the migration. All disabled until an
     * administrator enables them in /notifications/rules.
     */
    public static function defaultRules(): array
    {
        $app = self::app();

        return [
            $app.'.leave.submitted' => [
                'enabled' => false,
                'priority' => 'normal',
                'recipients' => [
                    ['kind' => 'supervisor', 'ref' => null],
                    ['kind' => 'approver', 'ref' => null],
                ],
                'messages' => [
                    'bn' => [
                        'ছুটির আবেদন জমা হয়েছে',
                        '{employee_name} ({emp_code}) {start_date} থেকে {end_date} পর্যন্ত {days} দিনের ছুটির আবেদন করেছেন (#{id})।',
                    ],
                    'en' => [
                        'Leave request submitted',
                        '{employee_name} ({emp_code}) requested {days} day(s) of {leave_type} from {start_date} to {end_date} (#{id}).',
                    ],
                ],
            ],
            $app.'.leave.approved' => [
                'enabled' => false,
                'priority' => 'normal',
                'recipients' => [['kind' => 'requester', 'ref' => null]],
                'messages' => [
                    'bn' => [
                        'ছুটি অনুমোদিত',
                        '{employee_name} এর ছুটির আবেদন #{id} ({start_date} - {end_date}) অনুমোদিত হয়েছে।',
                    ],
                    'en' => [
                        'Leave approved',
                        'Leave request #{id} for {employee_name} ({start_date} to {end_date}) was approved.',
                    ],
                ],
            ],
            $app.'.leave.rejected' => [
                'enabled' => false,
                'priority' => 'high',
                'recipients' => [['kind' => 'requester', 'ref' => null]],
                'messages' => [
                    'bn' => [
                        'ছুটি প্রত্যাখ্যাত',
                        '{employee_name} এর ছুটির আবেদন #{id} ({start_date} - {end_date}) প্রত্যাখ্যান করা হয়েছে।',
                    ],
                    'en' => [
                        'Leave rejected',
                        'Leave request #{id} for {employee_name} ({start_date} to {end_date}) was rejected.',
                    ],
                ],
            ],
            $app.'.employee.document_expiring' => [
                'enabled' => false,
                'priority' => 'high',
                'recipients' => [['kind' => 'approver', 'ref' => null]],
                'messages' => [
                    'bn' => [
                        'কর্মীর ডকুমেন্টের মেয়াদ শেষ হচ্ছে',
                        '{employee_name} ({emp_code}) এর {doc_type} ডকুমেন্ট {doc_no} এর মেয়াদ {expiry_date} তারিখে শেষ হবে ({days_remaining} দিন বাকি)।',
                    ],
                    'en' => [
                        'Employee document expiring',
                        '{employee_name} ({emp_code}) {doc_type} document {doc_no} expires on {expiry_date} ({days_remaining} day(s) left).',
                    ],
                ],
            ],
            $app.'.payroll.approved' => [
                'enabled' => false,
                'priority' => 'normal',
                'recipients' => [['kind' => 'requester', 'ref' => null]],
                'messages' => [
                    'bn' => [
                        'বেতন অনুমোদিত',
                        '{month} মাসের বেতন #{id} ({employee_name}, {emp_code}) অনুমোদিত হয়েছে।',
                    ],
                    'en' => [
                        'Payroll approved',
                        'Payroll #{id} for {employee_name} ({emp_code}) for {month} has been approved.',
                    ],
                ],
            ],
            $app.'.probation.ending' => [
                'enabled' => false,
                'priority' => 'high',
                'recipients' => [['kind' => 'approver', 'ref' => null]],
                'messages' => [
                    'bn' => [
                        'চাকরির প্রেষণকাল শেষ হচ্ছে',
                        '{employee_name} ({emp_code}) এর প্রেষণকাল {probation_end} তারিখে শেষ হবে (যোগদান {joining_date})।',
                    ],
                    'en' => [
                        'Probation ending',
                        'Probation of {employee_name} ({emp_code}) ends on {probation_end} (joined {joining_date}).',
                    ],
                ],
            ],
        ];
    }
}
