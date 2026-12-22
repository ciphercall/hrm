<?php

namespace App\Pcns;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * HRM side of the PCNS contract: who is active, what they may see, which
 * companies they may read, and who a rule resolves to.
 *
 * HRM's RBAC is the camelCase set (roles.roleName, permissions.name,
 * user_has_roles.userId/roleId, role_has_permissions.roleId/permissionId).
 * There is no user<->company pivot: `companies` is the site profile and
 * `sectors` carries no companyId, so company scope falls back to every active
 * company plus the synthetic `default` ref that records without a company use.
 */
final class Access
{
    public const DEFAULT_COMPANY = 'default';

    public static function active($u): bool
    {
        return $u
            && (int) ($u->status ?? 0) === 1
            && (int) ($u->isBanned ?? 0) !== 1
            && empty($u->deleted_at);
    }

    public static function isSuperAdmin($u): bool
    {
        return (int) ($u->isSuperAdmin ?? 0) === 1;
    }

    public static function isAdmin($u): bool
    {
        return (int) ($u->isAdmin ?? 0) === 1;
    }

    public static function allows($u, string $permission): bool
    {
        if (! self::active($u)) {
            return false;
        }
        // Admins bypass module permissions, never the rule editor.
        if (
            self::isSuperAdmin($u)
            || (self::isAdmin($u) && $permission !== 'notification.manage')
        ) {
            return true;
        }

        return DB::table('user_has_roles as ur')
            ->join('role_has_permissions as rp', 'rp.roleId', '=', 'ur.roleId')
            ->join('permissions as p', 'p.id', '=', 'rp.permissionId')
            ->where('ur.userId', (string) $u->id)
            ->where('p.name', $permission)
            ->exists();
    }

    /**
     * @return Collection<int, object{id:int|string,name:string}>
     */
    public static function companies($u): Collection
    {
        $query = DB::table('companies as c')
            ->whereNull('c.deleted_at')
            ->select('c.id', 'c.nameEn', 'c.nameBn');

        // Only scope by sector->company when HRM actually links sectors to a company.
        if (! self::isSuperAdmin($u) && Schema::hasColumn('sectors', 'companyId')) {
            $query->whereIn('c.id', function ($sub) use ($u) {
                $sub->from('user_manages_sectors as us')
                    ->join('sectors as s', 's.id', '=', 'us.sectorId')
                    ->whereNull('s.deleted_at')
                    ->where('us.userId', (string) $u->id)
                    ->select('s.companyId');
            });
        }

        $companies = $query->orderBy('c.id')->get()
            ->map(fn ($c) => (object) [
                'id' => (int) $c->id,
                'name' => self::companyName($c),
                'source' => 'companies',
            ])
            ->all();

        $companies[] = (object) [
            'id' => self::DEFAULT_COMPANY,
            'name' => 'Default',
            'source' => 'default',
        ];

        return collect($companies);
    }

    private static function companyName($c): string
    {
        $name = trim((string) ($c->nameEn ?? '')) ?: trim((string) ($c->nameBn ?? ''));

        return mb_substr($name !== '' ? $name : ('Company '.$c->id), 0, 150);
    }

    /**
     * Permission gate for deep links, re-checked on every resolve/preview.
     */
    public static function canView($user, string $routeKey, $record): bool
    {
        if (! self::active($user) || ! $record) {
            return false;
        }
        $app = Events::app();
        $permissions = match ($routeKey) {
            $app.'.leave.view' => [
                'leave.submitted.notify',
                'leave.approved.notify',
                'leave.rejected.notify',
            ],
            $app.'.employee.view' => [
                'employee.document_expiring.notify',
                'probation.ending.notify',
            ],
            $app.'.payroll.view' => ['payroll.approved.notify'],
            default => [],
        };
        if ($permissions) {
            $ok = false;
            foreach ($permissions as $permission) {
                if (self::allows($user, $permission)) {
                    $ok = true;
                    break;
                }
            }
            if (! $ok) {
                return false;
            }
        }
        $companyId = $record->company_id ?? null;
        if ($companyId === null || $companyId === '') {
            return true;
        }

        return self::companies($user)->contains(fn ($c) => (string) $c->id === (string) $companyId);
    }

    /**
     * Resolve a rule's recipient rows to active users that may see the record.
     */
    public static function resolve($rule, string $eventKey, $record): Collection
    {
        $def = Events::get($eventKey);
        if (! $def) {
            return collect();
        }
        $targets = DB::table('pcns_rule_recipients')->where('rule_id', $rule->id)->get();
        if ($targets->isEmpty()) {
            return collect();
        }
        $approverPermission = $def['approver_permission'] ?? null;
        $userIds = $targets->where('kind', 'user')->pluck('ref')->filter()->map(fn ($v) => (int) $v)->all();
        $roleIds = $targets->where('kind', 'role')->pluck('ref')->filter()->map(fn ($v) => (string) $v)->all();
        $wantsRequester = $targets->contains('kind', 'requester') && ! empty($record->cr_by);
        $wantsApprover = $targets->contains('kind', 'approver');
        $wantsSupervisor = $targets->contains('kind', 'supervisor');
        $leaderEmployeeIds = $wantsSupervisor
            ? Events::supervisorEmployeeIds($record->employee_id ?? null)
            : [];
        if (! $userIds && ! $roleIds && ! $wantsRequester && ! $leaderEmployeeIds && ! $wantsApprover) {
            return collect();
        }

        $users = DB::table('users')
            ->where('status', 1)
            ->whereNull('deleted_at')
            ->where(function ($q) use ($userIds, $roleIds, $wantsRequester, $record, $wantsApprover, $approverPermission, $leaderEmployeeIds) {
                if ($userIds) {
                    $q->orWhereIn('id', $userIds);
                }
                if ($roleIds) {
                    $q->orWhereIn('id', function ($sub) use ($roleIds) {
                        $sub->from('user_has_roles')->whereIn('roleId', $roleIds)->select('userId');
                    });
                }
                if ($wantsRequester) {
                    $q->orWhere('id', (int) $record->cr_by);
                }
                if ($leaderEmployeeIds) {
                    $q->orWhereIn('employeeId', $leaderEmployeeIds);
                }
                if ($wantsApprover) {
                    $q->orWhere('isSuperAdmin', '1')->orWhere('isAdmin', '1');
                    if ($approverPermission) {
                        $q->orWhereIn('id', function ($sub) use ($approverPermission) {
                            $sub->from('user_has_roles as ur')
                                ->join('role_has_permissions as rp', 'rp.roleId', '=', 'ur.roleId')
                                ->join('permissions as p', 'p.id', '=', 'rp.permissionId')
                                ->where('p.name', $approverPermission)
                                ->select('ur.userId');
                        });
                    }
                }
            });

        // Sector-scoped rule: only users who manage that sector receive it.
        if (! empty($rule->sector_id)) {
            $sectorId = (string) $rule->sector_id;
            $users->whereIn('id', function ($sub) use ($sectorId) {
                $sub->from('user_manages_sectors')
                    ->where('sectorId', $sectorId)
                    ->select('userId');
            });
        }

        return $users
            ->orderBy('id')
            ->get(['id', 'name', 'employeeId', 'status', 'isBanned', 'isAdmin', 'isSuperAdmin', 'deleted_at'])
            ->filter(fn ($u) => self::canView($u, $def['route_key'] ?? '', $record))
            ->values();
    }

    public static function lookupLists($u, array $companyIds): array
    {
        return [
            'roles' => DB::table('roles')->orderBy('id')->get(['id', 'roleName as name']),
            'users' => DB::table('users')
                ->where('status', 1)
                ->whereNull('deleted_at')
                ->orderBy('id')
                ->get(['id', 'name']),
            'sectors' => DB::table('sectors')
                ->whereNull('deleted_at')
                ->orderBy('id')
                ->get(['id', 'name']),
        ];
    }

    public static function catalogUsers(): array
    {
        return DB::table('users')
            ->orderBy('id')
            ->get(['id', 'name', 'status', 'isBanned', 'deleted_at'])
            ->map(fn ($u) => [
                'id' => (int) $u->id,
                'name' => mb_substr((string) ($u->name ?? ('User '.$u->id)), 0, 150),
                'active' => self::active($u),
            ])
            ->all();
    }

    public static function catalogCompanies(): array
    {
        $out = [[
            'local_company_id' => self::DEFAULT_COMPANY,
            'name' => 'Default',
        ]];
        foreach (DB::table('companies')->whereNull('deleted_at')->orderBy('id')->get(['id', 'nameEn', 'nameBn']) as $c) {
            $out[] = [
                'local_company_id' => (string) $c->id,
                'name' => self::companyName($c),
            ];
        }

        return $out;
    }
}
