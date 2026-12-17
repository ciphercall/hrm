<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('zkteco_device_statuses')) {
            return;
        }

        Schema::create('zkteco_device_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('status_hash', 64)->unique();
            $table->unsignedBigInteger('raw_log_id')->nullable()->index();
            $table->string('device_sn', 120)->index();
            $table->dateTime('status_time')->nullable()->index();
            $table->string('sensor', 40)->nullable();
            $table->string('relay', 40)->nullable();
            $table->string('alarm', 120)->nullable();
            $table->string('door', 40)->nullable();
            $table->string('source', 20)->default('rtstate')->index();
            $table->json('payload')->nullable();
            $table->dateTime('recorded_at')->nullable()->index();
            $table->timestamps();

            $table->index(['device_sn', 'status_time']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('zkteco_device_statuses');
    }
};