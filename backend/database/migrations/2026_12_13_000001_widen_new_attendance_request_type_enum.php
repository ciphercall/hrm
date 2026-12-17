<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Machine days mirrored from the ZKTeco/Hikvision app carry vendor request
     * types (`zkteco_daily_span`, `hikvision_daily_span`). The original enum
     * only allowed mobile/manual types, so a mirrored machine day truncated
     * to '' instead of storing. Widen the enum; existing values unchanged.
     */
    public function up(): void
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return;
        }

        DB::statement(
            "ALTER TABLE `new_attendance_requests`
             MODIFY `requestType` ENUM('self_punch','manual_attendance','punch_correction','zkteco_daily_span','hikvision_daily_span')
             NOT NULL"
        );
    }

    public function down(): void
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return;
        }

        DB::statement(
            "ALTER TABLE `new_attendance_requests`
             MODIFY `requestType` ENUM('self_punch','manual_attendance','punch_correction')
             NOT NULL"
        );
    }
};
