<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasTable('new_attendance_devices')) {
            return;
        }

        Schema::table('new_attendance_devices', function (Blueprint $table) {
            if (! Schema::hasColumn('new_attendance_devices', 'deviceType')) {
                $table->string('deviceType', 30)->nullable()->after('sectorId')->index();
            }
            if (! Schema::hasColumn('new_attendance_devices', 'ownerEmployeeId')) {
                $table->unsignedBigInteger('ownerEmployeeId')->nullable()->after('deviceType')->index();
            }
            if (! Schema::hasColumn('new_attendance_devices', 'deviceIdentifier')) {
                $table->string('deviceIdentifier', 150)->nullable()->after('deviceCode')->index();
            }
            if (! Schema::hasColumn('new_attendance_devices', 'meta')) {
                $table->json('meta')->nullable()->after('vendor');
            }
            if (! Schema::hasColumn('new_attendance_devices', 'approvedAt')) {
                $table->timestamp('approvedAt')->nullable()->after('status');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('new_attendance_devices')) {
            return;
        }

        Schema::table('new_attendance_devices', function (Blueprint $table) {
            $columns = array_filter([
                Schema::hasColumn('new_attendance_devices', 'deviceType') ? 'deviceType' : null,
                Schema::hasColumn('new_attendance_devices', 'ownerEmployeeId') ? 'ownerEmployeeId' : null,
                Schema::hasColumn('new_attendance_devices', 'deviceIdentifier') ? 'deviceIdentifier' : null,
                Schema::hasColumn('new_attendance_devices', 'meta') ? 'meta' : null,
                Schema::hasColumn('new_attendance_devices', 'approvedAt') ? 'approvedAt' : null,
            ]);

            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};