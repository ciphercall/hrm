<?php

namespace Tests\Feature;

use App\Models\NewAttendanceRequest;
use App\Services\AttendanceRequestWorkflowService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Check-in and check-out must each keep their own GPS fix.
 *
 * The daily row is keyed by employee + date, so a single lat/lng pair meant the
 * second punch of the day overwrote the first and the grid showed the same
 * place for both sides. These tests pin the split.
 */
class DirectionalGpsTest extends TestCase
{
    use DatabaseTransactions;

    private function employeeId(string $empId): int
    {
        return (int) DB::table('employees')->insertGetId([
            'emp_id' => $empId,
            'first_name' => 'Directional',
            'last_name' => 'Gps',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * @param  array{lat: float, lng: float, address: string}  $location
     * @return array<string, mixed>
     */
    private function punch(int $employeeId, string $direction, array $location, string $time): array
    {
        return [
            'employeeId' => $employeeId,
            'direction' => $direction,
            'requestType' => 'self_punch',
            'requestedInTime' => $time,
            'requestedOutTime' => $time,
            'deviceType' => 'android',
            'deviceIdentifier' => 'android-5b2f8552d57f5083',
            'lat' => $location['lat'],
            'lng' => $location['lng'],
            'address' => $location['address'],
        ];
    }

    public function test_check_in_and_check_out_keep_their_own_coordinates(): void
    {
        $employeeId = $this->employeeId('dir-gps-1');
        $service = app(AttendanceRequestWorkflowService::class);

        $service->submitOrUpdate($this->punch($employeeId, 'in', [
            'lat' => 23.8103,
            'lng' => 90.4125,
            'address' => 'Gulshan, Dhaka',
        ], '2026-11-30 08:29:00'));

        $service->submitOrUpdate($this->punch($employeeId, 'out', [
            'lat' => 23.7465,
            'lng' => 90.3760,
            'address' => 'Mirpur, Dhaka',
        ], '2026-11-30 18:05:00'));

        $row = NewAttendanceRequest::query()
            ->where('employeeId', $employeeId)
            ->whereDate('attDate', '2026-11-30')
            ->firstOrFail();

        // Each side keeps its own fix...
        $this->assertEqualsWithDelta(23.8103, (float) $row->requestedInLat, 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $row->requestedInLng, 0.00001);
        $this->assertSame('Gulshan, Dhaka', $row->requestedInAddress);

        $this->assertEqualsWithDelta(23.7465, (float) $row->requestedOutLat, 0.00001);
        $this->assertEqualsWithDelta(90.3760, (float) $row->requestedOutLng, 0.00001);
        $this->assertSame('Mirpur, Dhaka', $row->requestedOutAddress);

        // ...and the legacy pair still tracks the check-in for older readers.
        $this->assertEqualsWithDelta(23.8103, (float) $row->lat, 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $row->lng, 0.00001);
        $this->assertSame('Gulshan, Dhaka', $row->address);
    }

    public function test_a_check_out_punch_never_relocates_the_check_in(): void
    {
        $employeeId = $this->employeeId('dir-gps-2');
        $service = app(AttendanceRequestWorkflowService::class);

        $service->submitOrUpdate($this->punch($employeeId, 'in', [
            'lat' => 23.8103,
            'lng' => 90.4125,
            'address' => 'Gulshan, Dhaka',
        ], '2026-11-29 08:30:00'));

        $service->submitOrUpdate($this->punch($employeeId, 'out', [
            'lat' => 24.0000,
            'lng' => 91.0000,
            'address' => 'Somewhere Far',
        ], '2026-11-29 18:00:00'));

        $row = NewAttendanceRequest::query()
            ->where('employeeId', $employeeId)
            ->whereDate('attDate', '2026-11-29')
            ->firstOrFail();

        $this->assertEqualsWithDelta(23.8103, (float) $row->lat, 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $row->lng, 0.00001);
        $this->assertSame('Gulshan, Dhaka', $row->address);
    }
}
