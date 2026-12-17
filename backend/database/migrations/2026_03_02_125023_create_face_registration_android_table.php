<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateFaceRegistrationAndroidTable extends Migration
{
    public function up()
    {
        Schema::create('face_registration_android', function (Blueprint $table) {

            $table->id();

            // Company & Sector
            $table->unsignedBigInteger('companyId')->nullable()->index();
            $table->unsignedBigInteger('sectorId')->nullable()->index();

            // Employee Identity
            $table->unsignedBigInteger('employeeId')->index();

            // ZKTeco linking
            $table->string('zktecoPin', 50)->nullable()->index();

            // Device linking
            $table->string('deviceCode', 100)->nullable()->index();
            $table->string('deviceSn', 100)->nullable()->index();

            // Registration tracking
            $table->integer('registrationVersion')->default(1);
            $table->integer('captureCount')->default(5);

            // Face embeddings (encrypted)
            $table->longText('avgEmbeddingEnc');

            $table->longText('captureEmbeddingsEnc')->nullable();
            $table->longText('adaptiveEmbeddingsEnc')->nullable();

            // Quality info
            $table->json('registrationQuality')->nullable();

            // App info
            $table->string('appVersion', 50)->nullable();
            $table->string('sdkVersion', 50)->nullable();

            // Verification tracking
            $table->timestamp('registeredAt')->nullable();
            $table->timestamp('lastVerifiedAt')->nullable();

            $table->integer('verifyCount')->default(0);

            // Status control
            $table->enum('status', ['active','inactive', 'revoked', 'superseded'])
                ->default('active')
                ->index();

            $table->boolean('isPrimary')
                ->default(true)
                ->index();

            $table->timestamp('revokedAt')->nullable();

            $table->text('revokeReason')->nullable();

            // Audit fields
            $table->unsignedBigInteger('crBy')->nullable();
            $table->unsignedBigInteger('appBy')->nullable();

            // Standard timestamps
            $table->timestamps();
            $table->softDeletes();

            // Recommended unique constraint:
            $table->unique(
                ['employeeId', 'registrationVersion'],
                'uq_face_registration_employee_version'
            );

        });
    }

    public function down()
    {
        Schema::dropIfExists('face_registration_android');
    }
}
