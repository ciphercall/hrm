<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('new_attendance_logs')) {
            return;
        }

        Schema::create('new_attendance_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('employeeId')->index();
            $table->dateTime('logTime')->index();
            $table->string('deviceId', 120)->nullable()->index();
            $table->string('source', 30)->default('biometric')->index();
            $table->timestamps();

            $table->unique(['employeeId', 'logTime', 'deviceId', 'source'], 'uq_new_attendance_logs_identity');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('new_attendance_logs');
    }
};