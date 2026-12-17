<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Permissions that gate the sales and POS parts of the attendance mobile app,
 * plus the role that scopes them to a depot.
 *
 * These are ordinary permissions in the HRM catalogue, so they can be assigned
 * to any role through the existing role screens — no new mechanism. They are
 * seeded here rather than in RolePermissionSeeder because that seeder truncates
 * the permission table and writes columns this schema does not have (see
 * docs/SMS_SENDING.md).
 *
 * `Depot In-Charge` is seeded with the two read permissions because that is
 * exactly what the client described the role doing: seeing the sales and POS
 * screens. Its *scope* — which depot, and whether the view is depot-wide —
 * comes from the user form's Sectors field, not from the role. Admins can
 * change either afterwards.
 */
return new class extends Migration
{
    private const PERMISSIONS = [
        'salesOrder.read',
        'salesOrder.create',
        'posOrder.read',
    ];

    private const DEPOT_ROLE = 'Depot In-Charge';

    private const DEPOT_ROLE_PERMISSIONS = [
        'salesOrder.read',
        'posOrder.read',
    ];

    public function up(): void
    {
        if (! Schema::hasTable('permissions')) {
            return;
        }

        DB::table('permissions')->insertOrIgnore(
            array_map(fn (string $name) => ['name' => $name], self::PERMISSIONS)
        );

        if (! Schema::hasTable('roles') || ! Schema::hasTable('role_has_permissions')) {
            return;
        }

        $roleId = DB::table('roles')->where('roleName', self::DEPOT_ROLE)->value('id');

        if ($roleId === null) {
            $roleId = DB::table('roles')->insertGetId(['roleName' => self::DEPOT_ROLE]);
        }

        $permissionIds = DB::table('permissions')
            ->whereIn('name', self::DEPOT_ROLE_PERMISSIONS)
            ->pluck('id');

        foreach ($permissionIds as $permissionId) {
            DB::table('role_has_permissions')->insertOrIgnore([
                'roleId' => (string) $roleId,
                'permissionId' => (string) $permissionId,
            ]);
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('permissions')) {
            return;
        }

        DB::table('permissions')
            ->whereIn('name', self::PERMISSIONS)
            ->delete();
    }
};
