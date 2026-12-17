<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasTable('face_registration_android')) {
            return;
        }

        DB::table('face_registration_android')
            ->whereNotNull('employeeId')
            ->update([
                'zktecoPin' => DB::raw('CAST(employeeId AS CHAR)'),
                'updated_at' => now(),
            ]);
    }

    public function down(): void
    {
    }
};