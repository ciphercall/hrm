<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Check-in and check-out need their own GPS fix.
 *
 * `new_attendance_requests` is one row per employee-day and carried a single
 * lat/lng/address triple. Whichever punch landed last overwrote it, so a day
 * with a morning and an evening punch showed the same place for both. Device
 * provenance is already stored per direction (requestedInDeviceType /
 * requestedOutDeviceType); the location has to follow the same shape.
 *
 * The legacy lat/lng/address columns stay and keep meaning "the check-in fix",
 * so existing readers and older rows are unaffected.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('new_attendance_requests', function (Blueprint $table) {
            if (! Schema::hasColumn('new_attendance_requests', 'requestedInLat')) {
                $table->decimal('requestedInLat', 10, 7)->nullable()->after('address');
            }
            if (! Schema::hasColumn('new_attendance_requests', 'requestedInLng')) {
                $table->decimal('requestedInLng', 10, 7)->nullable()->after('requestedInLat');
            }
            if (! Schema::hasColumn('new_attendance_requests', 'requestedInAddress')) {
                $table->string('requestedInAddress', 255)->nullable()->after('requestedInLng');
            }
            if (! Schema::hasColumn('new_attendance_requests', 'requestedOutLat')) {
                $table->decimal('requestedOutLat', 10, 7)->nullable()->after('requestedInAddress');
            }
            if (! Schema::hasColumn('new_attendance_requests', 'requestedOutLng')) {
                $table->decimal('requestedOutLng', 10, 7)->nullable()->after('requestedOutLat');
            }
            if (! Schema::hasColumn('new_attendance_requests', 'requestedOutAddress')) {
                $table->string('requestedOutAddress', 255)->nullable()->after('requestedOutLng');
            }
        });

        $this->seedDirectionalFromLegacy();
    }

    public function down(): void
    {
        Schema::table('new_attendance_requests', function (Blueprint $table) {
            foreach ([
                'requestedInLat',
                'requestedInLng',
                'requestedInAddress',
                'requestedOutLat',
                'requestedOutLng',
                'requestedOutAddress',
            ] as $column) {
                if (Schema::hasColumn('new_attendance_requests', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }

    /**
     * A day that only ever carried the shared fix is a check-in location: the
     * first punch is what created the row. Seeding the directional columns keeps
     * the grid showing what it shows today instead of blanking every old day.
     */
    private function seedDirectionalFromLegacy(): void
    {
        if (! Schema::hasColumn('new_attendance_requests', 'requestedInLat')) {
            return;
        }
        if (! Schema::hasColumn('new_attendance_requests', 'lat')) {
            return;
        }

        DB::table('new_attendance_requests')
            ->whereNull('requestedInLat')
            ->whereNotNull('lat')
            ->whereNotNull('lng')
            ->update([
                'requestedInLat' => DB::raw('lat'),
                'requestedInLng' => DB::raw('lng'),
                'requestedInAddress' => DB::raw('address'),
            ]);
    }
};
