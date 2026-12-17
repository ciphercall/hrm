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
            if (! Schema::hasColumn('new_attendance_requests', 'requestedInBiometricMethod')) {
                $table->string('requestedInBiometricMethod', 20)->nullable()->after('requestedOutDeviceIdentifier');
            }

            if (! Schema::hasColumn('new_attendance_requests', 'requestedOutBiometricMethod')) {
                $table->string('requestedOutBiometricMethod', 20)->nullable()->after('requestedInBiometricMethod');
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
                Schema::hasColumn('new_attendance_requests', 'requestedInBiometricMethod') ? 'requestedInBiometricMethod' : null,
                Schema::hasColumn('new_attendance_requests', 'requestedOutBiometricMethod') ? 'requestedOutBiometricMethod' : null,
            ]));

            if (! empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
