<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('mobile_integrity_events')) {
            return;
        }

        Schema::create('mobile_integrity_events', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('employeeId')->nullable()->index();
            $table->string('deviceIdentifier', 150)->index();
            $table->string('type', 30);

            $table->json('detail')->nullable();

            // The clock the app claimed, and the clock the device itself showed
            // at the moment it reported the problem.
            $table->timestamp('clientInternetTime')->nullable();
            $table->timestamp('deviceTime')->nullable();

            $table->string('ip', 45)->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mobile_integrity_events');
    }
};
