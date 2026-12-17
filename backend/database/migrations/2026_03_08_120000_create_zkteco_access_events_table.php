<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('zkteco_access_events')) {
            return;
        }

        Schema::create('zkteco_access_events', function (Blueprint $table) {
            $table->id();
            $table->string('event_hash', 64)->unique();
            $table->unsignedBigInteger('raw_log_id')->nullable()->index();
            $table->string('device_sn', 120)->index();
            $table->unsignedBigInteger('employee_id')->nullable()->index();
            $table->unsignedInteger('pin')->nullable()->index();
            $table->dateTime('event_time')->index();
            $table->unsignedSmallInteger('event_code')->default(0);
            $table->string('event_label', 120);
            $table->string('event_category', 20)->index();
            $table->unsignedSmallInteger('door_number')->default(1);
            $table->unsignedSmallInteger('in_out_status')->default(2);
            $table->string('in_out_label', 20)->default('n/a');
            $table->unsignedSmallInteger('verify_type')->default(0);
            $table->string('verify_label', 30)->default('Other');
            $table->unsignedInteger('event_index')->nullable();
            $table->boolean('mask_detected')->default(false);
            $table->string('mask_flag', 20)->nullable();
            $table->decimal('temperature', 5, 2)->nullable();
            $table->string('source', 20)->default('rtlog')->index();
            $table->json('payload')->nullable();
            $table->dateTime('recorded_at')->nullable()->index();
            $table->timestamps();

            $table->index(['device_sn', 'event_time']);
            $table->index(['device_sn', 'event_category', 'event_time'], 'zkteco_access_device_category_time_idx');
            $table->index(['pin', 'event_time']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('zkteco_access_events');
    }
};