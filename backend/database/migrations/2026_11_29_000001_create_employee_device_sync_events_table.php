<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateEmployeeDeviceSyncEventsTable extends Migration
{
    public function up()
    {
        if (Schema::hasTable('employee_device_sync_events')) {
            return;
        }

        Schema::create('employee_device_sync_events', function (Blueprint $table) {
            $table->id();
            $table->uuid('request_id')->unique();
            $table->unsignedBigInteger('employee_id');
            // approved | terminated
            $table->string('event', 20);
            $table->json('payload');
            // pending | sent | failed
            $table->string('status', 20)->default('pending');
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->text('last_error')->nullable();
            $table->json('device_report')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            // The retry sweep only reads this pair.
            $table->index(['status', 'created_at']);
            $table->index('employee_id');
        });
    }

    public function down()
    {
        Schema::dropIfExists('employee_device_sync_events');
    }
}
