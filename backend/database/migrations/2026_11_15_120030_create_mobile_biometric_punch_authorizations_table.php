<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('mobile_biometric_punch_authorizations')) {
            return;
        }

        Schema::create('mobile_biometric_punch_authorizations', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('employeeId')->index();
            $table->string('credentialId', 64);
            $table->string('direction', 10);
            $table->string('deviceIdentifier', 150)->nullable();

            $table->timestamp('authorizedAt')->nullable();
            $table->timestamp('expiresAt');
            $table->timestamp('consumedAt')->nullable();
            $table->unsignedBigInteger('attendanceRequestId')->nullable();

            $table->timestamps();

            $table->index(['employeeId', 'direction', 'consumedAt'], 'idx_mobile_biometric_punch_employee_direction_consumed');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mobile_biometric_punch_authorizations');
    }
};
