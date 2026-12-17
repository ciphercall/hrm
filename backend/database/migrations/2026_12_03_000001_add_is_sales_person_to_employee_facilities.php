<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Marks an employee as a sales person.
 *
 * Until now "sales person" was inferred at read time from department names and
 * four hardcoded sector ids (EmployeeFacilityController::getSalesEmployees).
 * That list decided who could see the sales and POS parts of the Android app,
 * so the client had no way to grant or revoke it per employee.
 *
 * The flag keeps the same people in scope on day one: the backfill below is a
 * faithful copy of the old heuristic. From then on the flag is the truth and
 * the heuristic is gone.
 */
return new class extends Migration
{
    private const LEGACY_DEPARTMENTS = [
        'Sales & Marketing',
        'Accounts Department',
        'IT Department',
    ];

    private const LEGACY_SECTOR_IDS = [13, 8, 14, 12];

    public function up(): void
    {
        if (! Schema::hasTable('employee_facilities')) {
            return;
        }

        if (! Schema::hasColumn('employee_facilities', 'isSalesPerson')) {
            Schema::table('employee_facilities', function (Blueprint $table) {
                $table->boolean('isSalesPerson')->default(false)->after('isFromFarm');
            });
        }

        $this->backfillFromLegacyHeuristic();
    }

    /**
     * Every employee the old roster would have returned is flagged, so nobody
     * who can see the sales screens today loses them on deploy.
     */
    private function backfillFromLegacyHeuristic(): void
    {
        $query = DB::table('employee_facilities')
            ->whereIn('status', ['approved', 'inactive'])
            ->where(function ($outer) {
                $outer
                    ->whereIn('departmentId', function ($inner) {
                        $inner
                            ->select('id')
                            ->from('departments')
                            ->whereIn('name', self::LEGACY_DEPARTMENTS);
                    })
                    ->orWhereIn('sectorId', self::LEGACY_SECTOR_IDS);
            });

        DB::table('employee_facilities')
            ->whereIn('id', function ($sub) use ($query) {
                $sub->fromSub((clone $query)->select('id'), 'ef')->select('id');
            })
            ->update(['isSalesPerson' => true]);
    }

    public function down(): void
    {
        if (Schema::hasColumn('employee_facilities', 'isSalesPerson')) {
            Schema::table('employee_facilities', function (Blueprint $table) {
                $table->dropColumn('isSalesPerson');
            });
        }
    }
};
