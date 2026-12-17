<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('sms_vendors')) {
            return;
        }

        Schema::create('sms_vendors', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('sourceId')->unique();
            $table->string('vendorCode', 30)->nullable()->index();
            $table->unsignedBigInteger('companyId')->nullable();
            $table->string('legalName', 500)->nullable();
            $table->string('displayName', 500)->nullable();
            $table->string('phone', 50)->nullable()->index();
            $table->string('email')->nullable();
            $table->string('vendorCategory', 20)->nullable();
            $table->string('vendorType', 20)->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->timestamp('syncedAt')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sms_vendors');
    }
};
