<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return;
        }

        DB::table('new_attendance_requests')
            ->whereNotNull('requestedInTime')
            ->whereNotNull('requestedOutTime')
            ->whereRaw('requestedOutTime < requestedInTime')
            ->update([
                'requestedOutTime' => null,
                'requestedOutDeviceType' => null,
                'requestedOutDeviceIdentifier' => null,
                'updated_at' => now(),
            ]);
    }

    public function down(): void
    {
    }
};