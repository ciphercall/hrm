<?php

namespace Tests\Feature;

use App\Models\EmployeeFacility;
use App\Models\Shift;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

/**
 * A self check-in is refused once the grace period after the shift start has
 * passed, and a self check-out once the grace period after the shift end has
 * passed. Terminal punches never come through this endpoint.
 *
 * The guard compares the *server* (internet) clock, so every case here pins time
 * with Carbon::setTestNow rather than sending a `requestedInTime`: that field is
 * only validated as `date`, and honouring it would let a back-dated punch
 * straight through the rule.
 *
 * DatabaseTransactions, never RefreshDatabase: this suite runs against the real
 * development database.
 */
class MobileCheckInWindowTest extends TestCase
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

        Carbon::setTestNow(Carbon::parse('2026-03-08 09:00:00'));
        $this->token = JWTAuth::fromUser($user);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function assignShift(?string $startTime, string $endTime = '17:00:00'): void
    {
        $shiftId = null;

        if ($startTime !== null) {
            $shiftId = Shift::create([
                'shiftName' => 'General',
                'startTime' => $startTime,
                'endTime' => $endTime,
            ])->id;
        }

        EmployeeFacility::query()->create([
            'employeeId' => $this->employeeId,
            'shiftId' => $shiftId,
            'status' => 'approved',
        ]);
    }

    private function punch(array $overrides = [])
    {
        return $this->withToken($this->token)->postJson(
            '/api/v1/mobile/attendance-requests',
            array_merge([
                'employee_id' => $this->employeeId,
                'direction' => 'in',
                'requestType' => 'self_punch',
            ], $this->androidPunchPayload($overrides))
        );
    }

    public function test_check_in_inside_the_grace_period_is_accepted(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:10:00'));

        $this->punch()->assertCreated()->assertJsonPath('success', true);
    }

    public function test_check_in_at_the_grace_boundary_is_accepted(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:15:00'));

        $this->punch()->assertCreated();
    }

    public function test_check_in_after_the_grace_period_is_refused(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:16:00'));

        $response = $this->punch();

        $response->assertStatus(422);
        $response->assertJsonPath('success', false);
        $this->assertStringContainsString('Check-in is closed', $response->json('message'));
        $this->assertStringContainsString('09:00 AM', $response->json('message'));
        $this->assertStringContainsString('General', $response->json('message'));
    }

    public function test_check_in_is_allowed_when_no_shift_is_assigned(): void
    {
        $this->assignShift(null);
        Carbon::setTestNow(Carbon::parse('2026-03-08 14:00:00'));

        $this->punch()->assertCreated();
    }

    public function test_check_in_is_allowed_when_there_is_no_facility_at_all(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-03-08 14:00:00'));

        $this->punch()->assertCreated();
    }

    public function test_check_out_inside_the_grace_period_is_accepted(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 17:10:00'));

        $this->punch(['direction' => 'out'])->assertCreated();
    }

    /**
     * Check-out is never refused on the window: the officer already punched in,
     * and a closed window must not trap them on site.
     */
    public function test_check_out_after_the_grace_period_is_accepted(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 18:00:00'));

        $response = $this->punch(['direction' => 'out']);

        $response->assertCreated()->assertJsonPath('success', true);
    }

    public function test_a_punch_correction_is_never_blocked_by_the_window(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 18:00:00'));

        $this->punch(['requestType' => 'punch_correction'])->assertCreated();
    }

    public function test_a_manual_attendance_entry_is_never_blocked_by_the_window(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 18:00:00'));

        $this->punch(['requestType' => 'manual_attendance'])->assertCreated();
    }

    /**
     * A night shift starts on one calendar day and the operator punches after
     * midnight. Anchoring the start time to "today" would put the deadline 23
     * hours away, so the window would never close — the guard rolls the
     * deadline back a day once it lands more than 12 hours ahead. Here the
     * 22:00 shift's deadline is 22:15 on the 8th, so a punch two and a half
     * hours into the shift is correctly refused.
     */
    public function test_a_night_shift_window_rolls_back_across_midnight(): void
    {
        $this->assignShift('22:00:00', '06:00:00');

        Carbon::setTestNow(Carbon::parse('2026-03-08 22:10:00'));
        $this->punch()->assertCreated();

        Carbon::setTestNow(Carbon::parse('2026-03-09 00:30:00'));
        $retry = $this->punch();
        $retry->assertStatus(422);
        $this->assertStringContainsString('10:00 PM', $retry->json('message'));
    }

    public function test_a_back_dated_requested_in_time_cannot_bypass_the_window(): void
    {
        $this->assignShift('09:00:00');
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:30:00'));

        $this->punch(['requestedInTime' => '2026-03-08T09:02:00'])
            ->assertStatus(422);
    }
}
