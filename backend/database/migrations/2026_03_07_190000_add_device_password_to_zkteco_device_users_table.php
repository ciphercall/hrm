<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('zkteco_device_users') || Schema::hasColumn('zkteco_device_users', 'device_password')) {
            return;
        }

        Schema::table('zkteco_device_users', function (Blueprint $table) {
            $table->text('device_password')->nullable()->after('disabled');
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('zkteco_device_users') || ! Schema::hasColumn('zkteco_device_users', 'device_password')) {
            return;
        }

        Schema::table('zkteco_device_users', function (Blueprint $table) {
            $table->dropColumn('device_password');
        });
    }
};