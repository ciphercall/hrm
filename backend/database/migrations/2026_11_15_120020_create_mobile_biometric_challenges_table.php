<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('mobile_biometric_challenges')) {
            return;
        }

        Schema::create('mobile_biometric_challenges', function (Blueprint $table) {
            $table->id();

            $table->string('credentialId', 64)->index();
            $table->char('nonceHash', 64);
            $table->string('purpose', 20);
            $table->timestamp('expiresAt')->index();
            $table->timestamp('consumedAt')->nullable();
            $table->string('ip', 45)->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mobile_biometric_challenges');
    }
};
