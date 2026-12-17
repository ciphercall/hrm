<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('zkteco_raw_logs')) {
            return;
        }

        Schema::table('zkteco_raw_logs', function (Blueprint $table) {
            $table->index(['endpoint', 'method', 'created_at'], 'zkteco_raw_logs_endpoint_method_created_at_idx');
            $table->index(['device_sn', 'endpoint', 'method', 'created_at'], 'zkteco_raw_logs_device_endpoint_method_created_at_idx');
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('zkteco_raw_logs')) {
            return;
        }

        Schema::table('zkteco_raw_logs', function (Blueprint $table) {
            $table->dropIndex('zkteco_raw_logs_endpoint_method_created_at_idx');
            $table->dropIndex('zkteco_raw_logs_device_endpoint_method_created_at_idx');
        });
    }
};