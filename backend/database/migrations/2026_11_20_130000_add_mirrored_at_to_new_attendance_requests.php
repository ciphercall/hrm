<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return;
        }

        Schema::table('new_attendance_requests', function (Blueprint $table) {
            if (! Schema::hasColumn('new_attendance_requests', 'mirrored_at')) {
                // Last successful push of this day to the ZKTeco backend. Null
                // means "not mirrored (yet)"; the sweep sends those rows again.
                $table->timestamp('mirrored_at')->nullable()->index();
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('new_attendance_requests')
            || ! Schema::hasColumn('new_attendance_requests', 'mirrored_at')) {
            return;
        }

        Schema::table('new_attendance_requests', function (Blueprint $table) {
            $table->dropColumn('mirrored_at');
        });
    }
};
