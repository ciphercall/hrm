<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('new_attendance_requests')) {
            return;
        }

        Schema::table('new_attendance_requests', function (Blueprint $table) {
            if (!Schema::hasColumn('new_attendance_requests', 'requestedInDeviceType')) {
                $table->string('requestedInDeviceType', 30)->nullable()->after('deviceIdentifier');
            }

            if (!Schema::hasColumn('new_attendance_requests', 'requestedInDeviceIdentifier')) {
                $table->string('requestedInDeviceIdentifier', 120)->nullable()->after('requestedInDeviceType');
            }

            if (!Schema::hasColumn('new_attendance_requests', 'requestedOutDeviceType')) {
                $table->string('requestedOutDeviceType', 30)->nullable()->after('requestedInDeviceIdentifier');
            }

            if (!Schema::hasColumn('new_attendance_requests', 'requestedOutDeviceIdentifier')) {
                $table->string('requestedOutDeviceIdentifier', 120)->nullable()->after('requestedOutDeviceType');
            }
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('new_attendance_requests')) {
            return;
        }

        Schema::table('new_attendance_requests', function (Blueprint $table) {
            $columns = array_values(array_filter([
                Schema::hasColumn('new_attendance_requests', 'requestedInDeviceType') ? 'requestedInDeviceType' : null,
                Schema::hasColumn('new_attendance_requests', 'requestedInDeviceIdentifier') ? 'requestedInDeviceIdentifier' : null,
                Schema::hasColumn('new_attendance_requests', 'requestedOutDeviceType') ? 'requestedOutDeviceType' : null,
                Schema::hasColumn('new_attendance_requests', 'requestedOutDeviceIdentifier') ? 'requestedOutDeviceIdentifier' : null,
            ]));

            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};