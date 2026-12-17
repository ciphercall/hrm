<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('mobile_biometric_credentials')) {
            return;
        }

        Schema::create('mobile_biometric_credentials', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('employeeId')->index();
            $table->unsignedBigInteger('userId')->index();

            $table->string('credentialId', 64)->unique();
            $table->string('platform', 20)->default('android');
            $table->string('deviceIdentifier', 150)->index();
            $table->string('keyAlias', 120)->nullable();
            $table->string('algorithm', 20)->default('ES256');

            $table->text('publicKey');

            $table->string('appVersion', 50)->nullable();
            $table->string('sdkVersion', 50)->nullable();

            $table->string('status', 20)->default('active');

            $table->timestamp('enrolledAt')->nullable();
            $table->timestamp('lastUsedAt')->nullable();
            $table->timestamp('revokedAt')->nullable();
            $table->string('revokeReason', 120)->nullable();

            $table->timestamps();

            $table->index(['employeeId', 'status'], 'idx_mobile_biometric_credentials_employee_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mobile_biometric_credentials');
    }
};
