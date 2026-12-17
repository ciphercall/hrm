<?php

namespace Tests\Unit;

use App\Services\Attendance\AttendancePunchPolicyService;
use Carbon\Carbon;
use Tests\TestCase;

class AttendancePunchPolicyServiceTest extends TestCase
{
    private function service(): AttendancePunchPolicyService
    {
        return app(AttendancePunchPolicyService::class);
    }

    public function test_checkout_shorter_than_two_minutes_is_removed(): void
    {
        $merged = $this->service()->filterMergedDay([
            'inTime' => Carbon::parse('2026-11-21 10:00:00'),
            'outTime' => Carbon::parse('2026-11-21 10:01:59'),
            'workMinutes' => 1,
            'lateMinutes' => 0,
            'attendanceType' => 'Present',
        ]);

        $this->assertInstanceOf(Carbon::class, $merged['inTime']);
        $this->assertNull($merged['outTime']);
        $this->assertSame(0, $merged['workMinutes']);
        // The check-in still exists, so the day stays Present.
        $this->assertSame('Present', $merged['attendanceType']);
    }

    public function test_exactly_two_minute_checkout_is_kept(): void
    {
        $out = Carbon::parse('2026-11-21 10:02:00');

        $merged = $this->service()->filterMergedDay([
            'inTime' => Carbon::parse('2026-11-21 10:00:00'),
            'outTime' => $out,
            'workMinutes' => 2,
            'lateMinutes' => 0,
            'attendanceType' => 'Present',
        ]);

        $this->assertInstanceOf(Carbon::class, $merged['outTime']);
        $this->assertSame($out->format('Y-m-d H:i:s'), $merged['outTime']->format('Y-m-d H:i:s'));
        $this->assertSame(2, $merged['workMinutes']);
        $this->assertSame('Present', $merged['attendanceType']);
    }

    public function test_same_time_checkout_is_removed(): void
    {
        $merged = $this->service()->filterMergedDay([
            'inTime' => Carbon::parse('2026-11-21 10:00:00'),
            'outTime' => Carbon::parse('2026-11-21 10:00:00'),
            'workMinutes' => 30,
            'attendanceType' => 'Present',
        ]);

        $this->assertNull($merged['outTime']);
        $this->assertSame(0, $merged['workMinutes']);
    }

    public function test_reversed_checkout_is_removed(): void
    {
        $merged = $this->service()->filterMergedDay([
            'inTime' => Carbon::parse('2026-11-21 10:05:00'),
            'outTime' => Carbon::parse('2026-11-21 10:00:00'),
            'workMinutes' => 30,
            'attendanceType' => 'Present',
        ]);

        $this->assertNull($merged['outTime']);
        $this->assertSame(0, $merged['workMinutes']);
    }

    public function test_orphan_checkout_without_checkin_is_removed_and_present_becomes_absent(): void
    {
        $merged = $this->service()->filterMergedDay([
            'inTime' => null,
            'outTime' => Carbon::parse('2026-11-21 18:00:00'),
            'workMinutes' => 45,
            'attendanceType' => 'Present',
        ]);

        $this->assertNull($merged['inTime']);
        $this->assertNull($merged['outTime']);
        $this->assertSame(0, $merged['workMinutes']);
        $this->assertSame('absent', $merged['attendanceType']);
    }

    public function test_invalid_timestamps_do_not_throw(): void
    {
        $merged = $this->service()->filterMergedDay([
            'inTime' => 'not-a-date',
            'outTime' => 'also-bad',
            'workMinutes' => 45,
            'attendanceType' => 'p',
        ]);

        $this->assertNull($merged['inTime']);
        $this->assertNull($merged['outTime']);
        $this->assertSame(0, $merged['workMinutes']);
        $this->assertSame('absent', $merged['attendanceType']);
    }

    public function test_apply_clears_out_fields_zeroes_work_and_refreshes_summary(): void
    {
        $employees = [[
            'employeeId' => 7,
            'summary' => [
                'totalWorkingMinutes' => 999,
                'presentCount' => 3,
                'absentCount' => 0,
                'lateCount' => 0,
            ],
            'dailyRows' => [
                [
                    'date' => '2026-11-21',
                    'inTime' => '2026-11-21 10:57:00',
                    'outTime' => '2026-11-21 10:58:59',
                    'workMinutes' => 1,
                    'attendanceType' => 'Present',
                    'inDeviceType' => 'zkteco',
                    'inDeviceIdentifier' => 'VGU6251500098',
                    'outDeviceType' => 'zkteco',
                    'outDeviceIdentifier' => 'VGU6251500098',
                    'outBiometricMethod' => 'fingerprint',
                    'outLat' => 23.7,
                    'outLng' => 90.4,
                    'outAddress' => 'Gate 2',
                ],
                [
                    'date' => '2026-11-22',
                    'inTime' => '2026-11-22 09:00:00',
                    'outTime' => '2026-11-22 18:00:00',
                    'workMinutes' => 540,
                    'attendanceType' => 'Present',
                    'inDeviceType' => 'zkteco',
                    'inDeviceIdentifier' => 'VGU6251500098',
                    'outDeviceType' => 'zkteco',
                    'outDeviceIdentifier' => 'VGU6251500098',
                ],
                [
                    'date' => '2026-11-23',
                    'inTime' => null,
                    'outTime' => '2026-11-23 18:00:00',
                    'workMinutes' => 540,
                    'attendanceType' => 'Present',
                    'outDeviceType' => 'zkteco',
                    'outDeviceIdentifier' => 'VGU6251500098',
                ],
            ],
        ]];

        $result = $this->service()->apply(
            $employees,
            [7 => 3],
            ['zkteco|VGU6251500098' => ['sectorId' => 5, 'ownerEmployeeId' => null]]
        );

        $employee = $result[0];
        $this->assertSame(3, $employee['sectorId']);

        // Short checkout row: out side fully cleared.
        $short = $employee['dailyRows'][0];
        $this->assertSame('2026-11-21 10:57:00', $short['inTime']);
        $this->assertNull($short['outTime']);
        $this->assertNull($short['outDeviceType']);
        $this->assertNull($short['outDeviceIdentifier']);
        $this->assertNull($short['outBiometricMethod']);
        $this->assertNull($short['outLat']);
        $this->assertNull($short['outLng']);
        $this->assertNull($short['outAddress']);
        $this->assertSame(0, $short['workMinutes']);
        $this->assertSame('Present', $short['attendanceType']);
        $this->assertSame('other', $short['inDeviceMatch']);
        $this->assertSame('none', $short['outDeviceMatch']);

        // Valid checkout row is untouched.
        $valid = $employee['dailyRows'][1];
        $this->assertSame('2026-11-22 18:00:00', $valid['outTime']);
        $this->assertSame('zkteco', $valid['outDeviceType']);
        $this->assertSame('VGU6251500098', $valid['outDeviceIdentifier']);
        $this->assertSame(540, $valid['workMinutes']);
        $this->assertSame('other', $valid['inDeviceMatch']);
        $this->assertSame('other', $valid['outDeviceMatch']);

        // Orphan checkout row: Present with no surviving punches becomes absent.
        $orphan = $employee['dailyRows'][2];
        $this->assertNull($orphan['outTime']);
        $this->assertNull($orphan['outDeviceType']);
        $this->assertNull($orphan['outDeviceIdentifier']);
        $this->assertSame(0, $orphan['workMinutes']);
        $this->assertSame('absent', $orphan['attendanceType']);
        $this->assertSame('none', $orphan['inDeviceMatch']);
        $this->assertSame('none', $orphan['outDeviceMatch']);

        // Existing summary keys are preserved; totals are refreshed.
        $summary = $employee['summary'];
        $this->assertSame(2, $summary['presentCount']);
        $this->assertSame(1, $summary['absentCount']);
        $this->assertSame(0, $summary['lateCount']);
        $this->assertSame(540, $summary['totalWorkingMinutes']);
        $this->assertSame(2, $summary['totalCheckInCount']);
        $this->assertSame(2, $summary['zktecoHikvisionCheckInCount']);
        $this->assertSame(0, $summary['mobileCheckInCount']);
        $this->assertSame(2, $summary['outSectorCheckInCount']);
        $this->assertSame(1, $summary['incompleteAttendanceCount']);
        $this->assertSame(0, $summary['otherCheckInCount']);
    }

    public function test_apply_clears_stale_out_metadata_when_checkout_is_blank(): void
    {
        $employees = [[
            'employeeId' => 8,
            'summary' => ['presentCount' => 1, 'absentCount' => 0, 'totalWorkingMinutes' => 45],
            'dailyRows' => [[
                'date' => '2026-11-24',
                'inTime' => '2026-11-24 09:00:00',
                'outTime' => '',
                'workMinutes' => 45,
                'attendanceType' => 'Present',
                'inDeviceType' => 'zkteco',
                'inDeviceIdentifier' => 'DEV-8',
                'outDeviceType' => 'zkteco',
                'outDeviceIdentifier' => 'DEV-8',
                'outLat' => 23.7,
                'outLng' => 90.4,
                'outAddress' => 'Gate 1',
            ]],
        ]];

        $result = $this->service()->apply($employees, [8 => 3], []);
        $row = $result[0]['dailyRows'][0];

        $this->assertNull($row['outTime']);
        $this->assertNull($row['outDeviceType']);
        $this->assertNull($row['outDeviceIdentifier']);
        $this->assertNull($row['outLat']);
        $this->assertNull($row['outLng']);
        $this->assertNull($row['outAddress']);
        $this->assertSame(0, $row['workMinutes']);
        $this->assertSame('none', $row['outDeviceMatch']);
        $this->assertSame(0, $result[0]['summary']['totalWorkingMinutes']);
        $this->assertSame(1, $result[0]['summary']['incompleteAttendanceCount']);
    }

    public function test_apply_computes_checkin_breakdown_counts(): void
    {
        $employees = [[
            'employeeId' => 11,
            'summary' => ['totalWorkingMinutes' => 0],
            'dailyRows' => [
                [
                    'date' => '2026-11-02',
                    'inTime' => '2026-11-02 09:00:00',
                    'outTime' => '2026-11-02 18:00:00',
                    'workMinutes' => 540,
                    'inDeviceType' => 'zkteco',
                    'inDeviceIdentifier' => 'DEV-SAME',
                ],
                [
                    'date' => '2026-11-03',
                    'inTime' => '2026-11-03 09:00:00',
                    'outTime' => null,
                    'workMinutes' => 0,
                    'inDeviceType' => 'hikvision',
                    'inDeviceIdentifier' => 'HK-OTHER',
                ],
                [
                    'date' => '2026-11-04',
                    'inTime' => '2026-11-04 09:00:00',
                    'outTime' => null,
                    'workMinutes' => 0,
                    'inDeviceType' => 'android',
                    'inDeviceIdentifier' => 'phone-1',
                ],
                [
                    'date' => '2026-11-05',
                    'inTime' => '2026-11-05 09:00:00',
                    'outTime' => '2026-11-05 18:00:00',
                    'workMinutes' => 480,
                    'inDeviceType' => 'hikvision',
                    'inDeviceIdentifier' => 'HK-UNKNOWN',
                ],
                [
                    'date' => '2026-11-06',
                    'inTime' => '2026-11-06 09:00:00',
                    'outTime' => null,
                    'workMinutes' => 0,
                    'inDeviceType' => 'web',
                    'inDeviceIdentifier' => 'portal',
                ],
                [
                    'date' => '2026-11-07',
                    'inTime' => null,
                    'outTime' => null,
                    'workMinutes' => 0,
                    'inDeviceType' => 'zkteco',
                    'inDeviceIdentifier' => 'DEV-SAME',
                ],
                [
                    'date' => '2026-11-08',
                    'inTime' => '',
                    'outTime' => '2026-11-08 18:00:00',
                    'workMinutes' => 30,
                    'attendanceType' => 'Present',
                    'inDeviceType' => 'zkteco',
                    'inDeviceIdentifier' => 'DEV-SAME',
                ],
            ],
        ]];

        $deviceSectors = [
            'zkteco|DEV-SAME' => ['sectorId' => 3, 'ownerEmployeeId' => null],
            'hikvision|HK-OTHER' => ['sectorId' => 9, 'ownerEmployeeId' => null],
        ];

        $result = $this->service()->apply($employees, [11 => 3], $deviceSectors);
        $employee = $result[0];
        $summary = $employee['summary'];

        $this->assertSame(1020, $summary['totalWorkingMinutes']);
        $this->assertSame(5, $summary['totalCheckInCount']);
        $this->assertSame(3, $summary['zktecoHikvisionCheckInCount']);
        $this->assertSame(1, $summary['mobileCheckInCount']);
        $this->assertSame(1, $summary['outSectorCheckInCount']);
        $this->assertSame(3, $summary['incompleteAttendanceCount']);
        $this->assertSame(1, $summary['otherCheckInCount']);

        $rows = $employee['dailyRows'];
        $this->assertSame('same', $rows[0]['inDeviceMatch']);
        $this->assertSame('other', $rows[1]['inDeviceMatch']);
        $this->assertSame('unknown', $rows[2]['inDeviceMatch']);
        $this->assertSame('unknown', $rows[3]['inDeviceMatch']);
        $this->assertNull($rows[6]['inTime']);
        $this->assertNull($rows[6]['outTime']);
        $this->assertSame(0, $rows[6]['workMinutes']);
        $this->assertSame('absent', $rows[6]['attendanceType']);
    }

    public function test_device_match_semantics(): void
    {
        $service = $this->service();
        $devices = [
            'zkteco|VGU6251500098' => ['sectorId' => 3, 'ownerEmployeeId' => 10],
            'hikvision|HK1' => ['sectorId' => 9, 'ownerEmployeeId' => null],
            'android|phone-null-sector' => ['sectorId' => null, 'ownerEmployeeId' => 10],
        ];

        // No punch time on that side => none.
        $this->assertSame('none', $service->deviceMatchFor(
            ['inTime' => null, 'inDeviceType' => 'zkteco', 'inDeviceIdentifier' => 'VGU6251500098'],
            'in',
            3,
            $devices
        ));
        $this->assertSame('none', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'zkteco', 'inDeviceIdentifier' => 'VGU6251500098'],
            'out',
            3,
            $devices
        ));

        // Missing / unusable device info => unknown.
        $this->assertSame('unknown', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00'],
            'in',
            3,
            $devices
        ));
        $this->assertSame('unknown', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'zkteco', 'inDeviceIdentifier' => 'multiple'],
            'in',
            3,
            $devices
        ));

        // ZKTeco `:pin` suffix is stripped before the registry lookup.
        $this->assertSame('same', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'zkteco', 'inDeviceIdentifier' => 'VGU6251500098:12'],
            'in',
            3,
            $devices
        ));
        $this->assertSame('other', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'zkteco', 'inDeviceIdentifier' => 'VGU6251500098:12'],
            'in',
            7,
            $devices
        ));

        // Registered to another sector => other.
        $this->assertSame('other', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'hikvision', 'inDeviceIdentifier' => 'HK1'],
            'in',
            3,
            $devices
        ));

        // Unregistered identifier, null device sector, or null employee sector => unknown.
        $this->assertSame('unknown', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'hikvision', 'inDeviceIdentifier' => 'HK-UNKNOWN'],
            'in',
            3,
            $devices
        ));
        $this->assertSame('unknown', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'android', 'inDeviceIdentifier' => 'phone-null-sector'],
            'in',
            3,
            $devices
        ));
        $this->assertSame('unknown', $service->deviceMatchFor(
            ['inTime' => '2026-11-21 09:00:00', 'inDeviceType' => 'zkteco', 'inDeviceIdentifier' => 'VGU6251500098'],
            'in',
            null,
            $devices
        ));

        // Pure helper mirrors the same rules.
        $this->assertSame('same', $service->deviceMatch('ZKTeco', 'VGU6251500098:99', 3, $devices));
        $this->assertSame('unknown', $service->deviceMatch('', 'VGU6251500098', 3, $devices));
    }

    public function test_checkin_breakdown_helper_ignores_rows_without_checkin(): void
    {
        $counts = $this->service()->checkInBreakdown([
            ['inTime' => null, 'outTime' => '2026-11-21 18:00:00', 'inDeviceType' => 'zkteco'],
            ['inTime' => '', 'outTime' => null, 'inDeviceType' => 'android'],
            ['inTime' => '2026-11-21 09:00:00', 'outTime' => null, 'inDeviceType' => 'zkteco', 'inDeviceMatch' => 'same'],
        ]);

        $this->assertSame(1, $counts['totalCheckInCount']);
        $this->assertSame(1, $counts['zktecoHikvisionCheckInCount']);
        $this->assertSame(0, $counts['mobileCheckInCount']);
        $this->assertSame(0, $counts['outSectorCheckInCount']);
        $this->assertSame(1, $counts['incompleteAttendanceCount']);
        $this->assertSame(0, $counts['otherCheckInCount']);
    }
}
