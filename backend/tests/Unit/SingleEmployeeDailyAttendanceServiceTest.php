<?php

namespace Tests\Unit;

use App\Services\Attendance\SingleEmployeeDailyAttendanceService;
use Carbon\Carbon;
use Tests\TestCase;

class SingleEmployeeDailyAttendanceServiceTest extends TestCase
{
    public function test_merge_sources_for_day_returns_integer_work_minutes_from_request_times(): void
    {
        $service = app(SingleEmployeeDailyAttendanceService::class);

        $requestRow = (object) [
            'requestedInTime' => '2026-06-20 14:34:14',
            'requestedOutTime' => '2026-06-20 16:47:32',
        ];

        $merged = $service->mergeSourcesForDay(null, null, $requestRow);

        $this->assertIsInt($merged['workMinutes']);
        $this->assertSame(133, $merged['workMinutes']);
    }

    public function test_merge_sources_for_day_rounds_fractional_minutes_from_log_span(): void
    {
        $service = app(SingleEmployeeDailyAttendanceService::class);

        $in = Carbon::parse('2026-06-21 10:34:50');
        $out = Carbon::parse('2026-06-21 20:00:07');

        $merged = $service->mergeSourcesForDay(null, [
            'first' => $in,
            'last' => $out,
        ], null);

        $this->assertIsInt($merged['workMinutes']);
        $this->assertGreaterThan(0, $merged['workMinutes']);
        $this->assertSame($merged['workMinutes'], (int) $merged['workMinutes']);
    }

    public function test_empty_present_detail_without_punches_becomes_absent(): void
    {
        $service = app(SingleEmployeeDailyAttendanceService::class);

        $detail = (object) [
            'lateMinutes' => 0,
            'attendanceType' => 'Present',
            'inTime' => null,
            'outTime' => null,
            'workMinutes' => 0,
        ];

        $merged = $service->mergeSourcesForDay($detail, null, null);

        $this->assertSame('absent', $merged['attendanceType']);
        $this->assertNull($merged['inTime']);
        $this->assertNull($merged['outTime']);
    }

    public function test_holiday_detail_without_punches_stays_holiday(): void
    {
        $service = app(SingleEmployeeDailyAttendanceService::class);

        $detail = (object) [
            'lateMinutes' => 0,
            'attendanceType' => 'Holiday',
            'inTime' => null,
            'outTime' => null,
            'workMinutes' => 0,
        ];

        $merged = $service->mergeSourcesForDay($detail, null, null);

        $this->assertSame('Holiday', $merged['attendanceType']);
    }

    public function test_blank_string_in_out_present_becomes_absent(): void
    {
        $service = app(SingleEmployeeDailyAttendanceService::class);

        $detail = (object) [
            'lateMinutes' => 0,
            'attendanceType' => 'Present',
            'inTime' => '   ',
            'outTime' => '',
            'workMinutes' => 0,
        ];

        $merged = $service->mergeSourcesForDay($detail, null, null);

        $this->assertSame('absent', $merged['attendanceType']);
        $this->assertNull($merged['inTime']);
        $this->assertNull($merged['outTime']);
    }
}
