<?php

namespace Tests\Feature;

use App\Models\NewAttendanceRequest;
use App\Services\MobileAttendanceMirrorService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * A mirrored mobile day must carry the phone's GPS fix.
 *
 * The attendance-write grid reads coordinates off the mirrored day; when the
 * mirror dropped them the punch rendered "No GPS" even though HRM held a fix.
 */
class MobileAttendanceMirrorGpsTest extends TestCase
{
    use DatabaseTransactions;

    private function makeEmployee(string $empId): int
    {
        return (int) DB::table('employees')->insertGetId([
            'emp_id' => $empId,
            'first_name' => 'Mirror',
            'last_name' => 'Target',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_mirrored_day_persists_and_returns_the_phone_fix(): void
    {
        $employeeId = $this->makeEmployee('mirror-gps-1');

        $day = app(MobileAttendanceMirrorService::class)->ingest(
            $employeeId,
            '2026-11-30',
            '2026-11-30 08:29:00',
            null,
            'self_punch',
            'zkteco',
            23.8103,
            90.4125,
            'Gulshan, Dhaka'
        );

        $this->assertEqualsWithDelta(23.8103, (float) $day['lat'], 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $day['lng'], 0.00001);
        $this->assertSame('Gulshan, Dhaka', $day['address']);

        $row = NewAttendanceRequest::query()
            ->where('employeeId', $employeeId)
            ->whereDate('attDate', '2026-11-30')
            ->first();

        $this->assertNotNull($row);
        $this->assertEqualsWithDelta(23.8103, (float) $row->lat, 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $row->lng, 0.00001);
    }

    public function test_a_later_mirror_never_relocates_a_punch_that_already_has_a_fix(): void
    {
        $employeeId = $this->makeEmployee('mirror-gps-2');
        $mirror = app(MobileAttendanceMirrorService::class);

        $mirror->ingest(
            $employeeId,
            '2026-11-30',
            '2026-11-30 08:29:00',
            null,
            'self_punch',
            'zkteco',
            23.8103,
            90.4125,
            'Gulshan, Dhaka'
        );

        $second = $mirror->ingest(
            $employeeId,
            '2026-11-30',
            null,
            '2026-11-30 18:05:00',
            'self_punch',
            'zkteco',
            24.0000,
            91.0000,
            'Somewhere Else'
        );

        $this->assertEqualsWithDelta(23.8103, (float) $second['lat'], 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $second['lng'], 0.00001);
        $this->assertSame('Gulshan, Dhaka', $second['address']);
    }
}
