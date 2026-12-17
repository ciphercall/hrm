<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('sms_dealers')) {
            return;
        }

        Schema::create('sms_dealers', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('sourceId')->unique();
            $table->string('dealerCode', 40)->nullable()->index();
            $table->string('tradeName')->nullable();
            $table->string('tradeNameBn')->nullable();
            $table->string('contactPerson')->nullable();
            $table->string('phone', 50)->nullable()->index();
            $table->string('alterPhone', 50)->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->string('dealerGroup', 50)->nullable();
            $table->string('dealerType', 50)->nullable();
            $table->unsignedBigInteger('zoneId')->nullable();
            $table->string('zoneName')->nullable();
            $table->unsignedBigInteger('districtId')->nullable();
            $table->string('districtName')->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->timestamp('syncedAt')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sms_dealers');
    }
};
