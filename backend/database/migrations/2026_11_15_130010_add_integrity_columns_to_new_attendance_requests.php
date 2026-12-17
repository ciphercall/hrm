<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return;
        }

        Schema::table('new_attendance_requests', function (Blueprint $table) {
            if (! Schema::hasColumn('new_attendance_requests', 'lateMinutes')) {
                $table->integer('lateMinutes')->nullable()->after('reason');
            }

            if (! Schema::hasColumn('new_attendance_requests', 'outsideWindow')) {
                $table->boolean('outsideWindow')->default(false)->after('lateMinutes');
            }

            if (! Schema::hasColumn('new_attendance_requests', 'timeSource')) {
                $table->string('timeSource', 20)->nullable()->after('outsideWindow');
            }

            if (! Schema::hasColumn('new_attendance_requests', 'gpsAccuracyMeters')) {
                $table->decimal('gpsAccuracyMeters', 8, 2)->nullable()->after('timeSource');
            }

            if (! Schema::hasColumn('new_attendance_requests', 'integrityFlags')) {
                $table->json('integrityFlags')->nullable()->after('gpsAccuracyMeters');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return;
        }

        Schema::table('new_attendance_requests', function (Blueprint $table) {
            $columns = array_values(array_filter([
                Schema::hasColumn('new_attendance_requests', 'lateMinutes') ? 'lateMinutes' : null,
                Schema::hasColumn('new_attendance_requests', 'outsideWindow') ? 'outsideWindow' : null,
                Schema::hasColumn('new_attendance_requests', 'timeSource') ? 'timeSource' : null,
                Schema::hasColumn('new_attendance_requests', 'gpsAccuracyMeters') ? 'gpsAccuracyMeters' : null,
                Schema::hasColumn('new_attendance_requests', 'integrityFlags') ? 'integrityFlags' : null,
            ]));

            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
