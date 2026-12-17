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
            if (! Schema::hasColumn('new_attendance_devices', 'ignoredAt')) {
                $table->timestamp('ignoredAt')->nullable()->after('approvedAt')->index();
            }
            if (! Schema::hasColumn('new_attendance_devices', 'ignoredBy')) {
                $table->unsignedBigInteger('ignoredBy')->nullable()->after('ignoredAt')->index();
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
                Schema::hasColumn('new_attendance_devices', 'ignoredBy') ? 'ignoredBy' : null,
                Schema::hasColumn('new_attendance_devices', 'ignoredAt') ? 'ignoredAt' : null,
            ]);

            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
