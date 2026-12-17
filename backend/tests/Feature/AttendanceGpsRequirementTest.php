<?php

namespace Tests\Feature;

use App\Models\EmployeeFacility;
use App\Models\NewAttendanceRequest;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

/**
 * An Android punch is only evidence when it carries a trustworthy GPS fix, so
 * the endpoint refuses coordinate-free, mock-location and stale-fix punches.
 *
 * Every GPS failure answers the same tiny envelope the app already knows how to
 * show: `{"success": false, "message": "gps_required" | "gps_untrusted"}`.
 */
class AttendanceGpsRequirementTest extends TestCase
{
    use DatabaseTransactions;
    use BiometricTestHelpers;

    private string $token;
    private int $employeeId;

    protected function setUp(): void
    {
        parent::setUp();

        $employee = $this->newEmployee();
        $user = User::factory()->create([
            'employeeId' => (string) $employee->id,
            'status' => 1,
            'isBanned' => '0',
            'mobileAppAccess' => 1,
        ]);

        $this->employeeId = (int) $employee->id;
        $this->token = JWTAuth::fromUser($user);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function punch(array $overrides = [])
    {
        return $this->withToken($this->token)->postJson('/api/v1/mobile/attendance-requests', array_merge([
            'direction' => 'in',
            'requestType' => 'self_punch',
            'deviceIdentifier' => 'gps-test-device',
        ], $overrides));
    }

    public function test_a_punch_without_coordinates_is_refused(): void
    {
        $response = $this->punch(['gps_accuracy' => 10]);

        $response->assertStatus(422);
        $response->assertJsonPath('success', false);
        $response->assertJsonPath('message', 'gps_required');
    }

    public function test_a_punch_with_null_island_coordinates_is_refused(): void
    {
        $this->punch(['lat' => 0, 'lng' => 0, 'gps_accuracy' => 10])
            ->assertStatus(422)
            ->assertJsonPath('message', 'gps_required');
    }

    public function test_a_punch_without_an_accuracy_figure_is_refused(): void
    {
        $this->punch(['lat' => 23.8103, 'lng' => 90.4125])
            ->assertStatus(422)
            ->assertJsonPath('message', 'gps_untrusted');
    }

    public function test_a_punch_with_a_too_coarse_accuracy_is_refused(): void
    {
        $max = (float) config('attendance.max_gps_accuracy_meters', 100);

        $this->punch(['lat' => 23.8103, 'lng' => 90.4125, 'gps_accuracy' => $max + 1])
            ->assertStatus(422)
            ->assertJsonPath('message', 'gps_untrusted');
    }

    public function test_a_mocked_location_is_refused(): void
    {
        $this->punch([
            'lat' => 23.8103,
            'lng' => 90.4125,
            'gps_accuracy' => 8,
            'gps_mocked' => true,
        ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'gps_untrusted');
    }

    public function test_a_stale_gps_fix_is_refused(): void
    {
        $maxAge = (int) config('attendance.max_punch_gps_age_seconds', 120);

        $this->punch([
            'lat' => 23.8103,
            'lng' => 90.4125,
            'gps_accuracy' => 8,
            'gps_timestamp' => Carbon::now()->subSeconds($maxAge + 60)->toIso8601String(),
        ])
            ->assertStatus(422)
            ->assertJsonPath('message', 'gps_untrusted');
    }

    public function test_a_valid_gps_payload_is_accepted_and_persisted(): void
    {
        $this->assertFalse(
            EmployeeFacility::query()
                ->where('employeeId', $this->employeeId)
                ->whereIn('status', ['approved', 'Approved'])
                ->exists()
        );

        $response = $this->punch([
            'lat' => 23.8103,
            'lng' => 90.4125,
            'gps_accuracy' => 8.25,
        ]);

        $response->assertCreated()->assertJsonPath('success', true);

        $request = NewAttendanceRequest::query()->find((int) $response->json('request.id'));

        $this->assertNotNull($request);
        $this->assertEqualsWithDelta(23.8103, (float) $request->lat, 0.00001);
        $this->assertEqualsWithDelta(90.4125, (float) $request->lng, 0.00001);
        $this->assertEqualsWithDelta(8.25, (float) $request->gpsAccuracyMeters, 0.01);
    }
}
