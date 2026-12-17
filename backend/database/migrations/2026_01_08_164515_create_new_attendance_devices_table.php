<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('new_attendance_devices', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('companyId')->nullable()->index();
            $table->unsignedBigInteger('sectorId')->nullable()->index();

            $table->string('deviceCode', 64)->unique();   // e.g. ZKT-01, DEV-100
            $table->string('deviceName', 150)->nullable();
            $table->string('ipAddress', 64)->nullable()->index();
            $table->string('port', 16)->nullable();
            $table->string('model', 80)->nullable();
            $table->string('vendor', 80)->nullable();

            // device location (optional)
            $table->decimal('lat', 10, 7)->nullable();
            $table->decimal('lng', 10, 7)->nullable();
            $table->string('address')->nullable();

            $table->boolean('active')->default(true)->index();
            $table->timestamp('lastSyncAt')->nullable()->index();

            $table->unsignedBigInteger('crBy')->nullable();
            $table->unsignedBigInteger('appBy')->nullable();
            $table->string('status', 32)->default('approved')->index();

            $table->softDeletes();
            $table->timestamps();

            $table->index(['sectorId','active'], 'idx_att_device_sector_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('new_attendance_devices');
    }
};
