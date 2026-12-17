<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasTable('zkteco_device_users') || Schema::hasColumn('zkteco_device_users', 'employeeId')) {
            return;
        }

        Schema::table('zkteco_device_users', function (Blueprint $table) {
            $table->unsignedBigInteger('employeeId')->nullable()->after('device_sn')->index();
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('zkteco_device_users') || ! Schema::hasColumn('zkteco_device_users', 'employeeId')) {
            return;
        }

        Schema::table('zkteco_device_users', function (Blueprint $table) {
            $table->dropColumn('employeeId');
        });
    }
};