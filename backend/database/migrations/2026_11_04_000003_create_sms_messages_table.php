<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('sms_messages')) {
            return;
        }

        Schema::create('sms_messages', function (Blueprint $table) {
            $table->id();
            $table->uuid('batchId')->index();
            $table->string('recipientType', 20)->index();
            $table->unsignedBigInteger('recipientId')->index();
            $table->string('recipientName')->nullable();
            $table->string('recipientPhone', 20)->nullable()->index();
            $table->text('message');
            $table->unsignedTinyInteger('segments')->default(1);
            $table->string('status', 20)->default('pending')->index();
            $table->integer('providerStatus')->nullable();
            $table->text('providerResponse')->nullable();
            $table->text('errorMessage')->nullable();
            $table->unsignedTinyInteger('attempts')->default(1);
            $table->unsignedBigInteger('sentBy')->nullable();
            $table->timestamp('sentAt')->nullable();
            $table->timestamps();

            $table->index(['recipientType', 'status'], 'idx_sms_messages_type_status');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sms_messages');
    }
};
