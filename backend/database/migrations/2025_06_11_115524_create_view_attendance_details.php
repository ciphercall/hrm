<?php
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Migrations\Migration;

class CreateViewAttendanceDetails extends Migration
{
    public function up(): void
    {
        DB::statement("
            CREATE OR REPLACE VIEW view_attendance_details AS
            SELECT
                a.id AS attendance_id,
                a.date,
                a.sectorId,
                s.name AS sectorName,
                a.shiftId,
                sh.shiftName,
                a.attendance,
                a.status,
                a.crBy,
                a.appBy

            FROM attendances a
            LEFT JOIN sectors s ON a.sectorId = s.id
            LEFT JOIN shifts sh ON a.shiftId = sh.id;
        ");
    }

    public function down(): void
    {
        DB::statement("DROP VIEW IF EXISTS view_attendance_details;");
    }
}
