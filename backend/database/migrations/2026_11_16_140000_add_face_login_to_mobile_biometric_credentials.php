<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Face sign-in reuses the biometric credential table: a face credential is the
 * same idea as a fingerprint one (something this device holds, revocable by HR),
 * but it authenticates with a hashed secret instead of a public key.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('mobile_biometric_credentials')) {
            return;
        }

        Schema::table('mobile_biometric_credentials', function (Blueprint $table) {
            if (! Schema::hasColumn('mobile_biometric_credentials', 'method')) {
                $table->string('method', 20)->default('fingerprint');
            }
            if (! Schema::hasColumn('mobile_biometric_credentials', 'secretHash')) {
                $table->string('secretHash', 255)->nullable();
            }
            if (! Schema::hasColumn('mobile_biometric_credentials', 'lastUsedLatitude')) {
                $table->decimal('lastUsedLatitude', 10, 7)->nullable();
                $table->decimal('lastUsedLongitude', 10, 7)->nullable();
                $table->decimal('lastUsedAccuracyMeters', 8, 2)->nullable();
            }
        });

        // A face credential has no key pair, only the hashed secret.
        if (Schema::hasColumn('mobile_biometric_credentials', 'publicKey') && DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE mobile_biometric_credentials MODIFY publicKey TEXT NULL');
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('mobile_biometric_credentials')) {
            return;
        }

        Schema::table('mobile_biometric_credentials', function (Blueprint $table) {
            foreach ([
                'method',
                'secretHash',
                'lastUsedLatitude',
                'lastUsedLongitude',
                'lastUsedAccuracyMeters',
            ] as $column) {
                if (Schema::hasColumn('mobile_biometric_credentials', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
