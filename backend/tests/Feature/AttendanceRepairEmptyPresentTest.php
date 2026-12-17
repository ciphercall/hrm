<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class AttendanceRepairEmptyPresentTest extends TestCase
{
    public function test_repair_empty_present_command_is_registered(): void
    {
        $this->artisan('attendance:repair-empty-present')
            ->expectsOutput('Pass --pretend or --force.')
            ->assertFailed();
    }

    public function test_repair_empty_present_updates_present_leaves_holiday(): void
    {
        try {
            if (! Schema::hasTable('new_attendance_details')) {
                $this->markTestSkipped('new_attendance_details missing');
            }
        } catch (\Throwable $e) {
            $this->markTestSkipped('Database unavailable: '.$e->getMessage());
        }

        $presentId = DB::table('new_attendance_details')->insertGetId([
            'newAttendanceId' => 1,
            'sectorId' => 1,
            'employeeId' => 1904,
            'attDate' => '2026-08-06',
            'attendanceType' => 'Present',
            'inTime' => null,
            'outTime' => null,
            'workMinutes' => 0,
            'lateMinutes' => 0,
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $holidayId = DB::table('new_attendance_details')->insertGetId([
            'newAttendanceId' => 1,
            'sectorId' => 1,
            'employeeId' => 1904,
            'attDate' => '2026-08-05',
            'attendanceType' => 'Holiday',
            'inTime' => null,
            'outTime' => null,
            'workMinutes' => 0,
            'lateMinutes' => 0,
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        try {
            $this->artisan('attendance:repair-empty-present', ['--force' => true])
                ->assertSuccessful();

            $this->assertSame(
                'absent',
                strtolower((string) DB::table('new_attendance_details')->where('id', $presentId)->value('attendanceType'))
            );
            $this->assertSame(
                'Holiday',
                DB::table('new_attendance_details')->where('id', $holidayId)->value('attendanceType')
            );
        } finally {
            DB::table('new_attendance_details')->whereIn('id', [$presentId, $holidayId])->delete();
        }
    }
}
