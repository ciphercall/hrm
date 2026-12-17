<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Store the client's face-embedding template version so the app can tell
     * whether a stored template was built by the model it is currently running.
     * Without it the value was dropped on the round-trip and every registration
     * looked stale.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('face_registration_android', 'template_version')) {
            Schema::table('face_registration_android', function (Blueprint $table) {
                $table->unsignedInteger('template_version')
                    ->default(0)
                    ->after('captureCount');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('face_registration_android', 'template_version')) {
            Schema::table('face_registration_android', function (Blueprint $table) {
                $table->dropColumn('template_version');
            });
        }
    }
};
