<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('zkteco_device_commands') || Schema::hasColumn('zkteco_device_commands', 'pin')) {
            return;
        }

        Schema::table('zkteco_device_commands', function (Blueprint $table) {
            $table->unsignedInteger('pin')->nullable()->after('device_sn');
            $table->index(['device_sn', 'pin']);
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('zkteco_device_commands') || !Schema::hasColumn('zkteco_device_commands', 'pin')) {
            return;
        }

        Schema::table('zkteco_device_commands', function (Blueprint $table) {
            $table->dropIndex(['device_sn', 'pin']);
            $table->dropColumn('pin');
        });
    }
};
