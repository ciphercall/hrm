<?php

namespace Tests\Feature;

use App\Models\EmployeeFacility;
use App\Models\FaceRegistrationAndroid;
use App\Models\NewAttendanceRequest;
use App\Models\Shift;
use App\Models\User;
use App\Services\AttendanceRequestWorkflowService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

/**
 * The shift window is enforced for Android self punches in both directions, and
 * only *recorded* for terminal punches.
 *
 * Time is pinned with Carbon::setTestNow because the window is evaluated against
 * internet time, which honours a frozen clock in the test environment.
 */
class AttendanceShiftWindowTest extends TestCase
{
    use DatabaseTransactions;
    use BiometricTestHelpers;

    private const TERMINAL_SN = 'ZK-TEST-01';

    private User $user;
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
        $this->user = $user;
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:00:00'));
    }

    /**
     * Minted per request: a test that rewinds the clock before setUp's instant
     * would otherwise present a token whose iat is in the future.
     */
    private function token(): string
    {
        return JWTAuth::fromUser($this->user);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function assignShift(string $start = '09:00:00', string $end = '17:00:00'): void
    {
        $shift = Shift::create([
            'shiftName' => 'Morning',
            'startTime' => $start,
            'endTime' => $end,
        ]);

        EmployeeFacility::query()->create([
            'employeeId' => $this->employeeId,
            'shiftId' => $shift->id,
            'status' => 'approved',
        ]);
    }

    private function punch(array $overrides = [])
    {
        return $this->withToken($this->token())->postJson(
            '/api/v1/mobile/attendance-requests',
            array_merge([
                'direction' => 'in',
                'requestType' => 'self_punch',
                'deviceIdentifier' => 'shift-window-device',
            ], $this->androidPunchPayload($overrides))
        );
    }

    private function terminalPunch(string $time, string $pin = 'zk-pin-one'): int
    {
        FaceRegistrationAndroid::query()->create([
            'employeeId' => $this->employeeId,
            'zktecoPin' => $pin,
            'avgEmbeddingEnc' => '',
            'status' => 'active',
            'isPrimary' => true,
        ]);

        $body = 'pin=' . $pin . "\ttime=" . $time . "\tevent=0\tverifytype=1\tinoutstatus=2";

        return app(AttendanceRequestWorkflowService::class)->submitDeviceRtlog(self::TERMINAL_SN, $body);
    }

    private function latestTerminalRequest(): NewAttendanceRequest
    {
        $row = NewAttendanceRequest::query()
            ->where('employeeId', $this->employeeId)
            ->where('deviceType', 'zkteco')
            ->latest('id')
            ->first();

        $this->assertNotNull($row, 'The terminal punch was not recorded.');

        return $row;
    }

    public function test_an_android_check_in_before_the_shift_is_accepted(): void
    {
        $this->assignShift();
        Carbon::setTestNow(Carbon::parse('2026-03-08 08:30:00'));

        $response = $this->punch();

        $response->assertCreated()->assertJsonPath('success', true);
        $this->assertFalse((bool) $response->json('request.outsideWindow'));
        $this->assertSame(0, (int) $response->json('request.lateMinutes'));
    }

    public function test_an_android_check_in_inside_the_window_is_accepted(): void
    {
        $this->assignShift();
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:05:00'));

        $this->punch()->assertCreated()->assertJsonPath('request.outsideWindow', false);
    }

    public function test_an_android_check_in_after_the_window_is_refused(): void
    {
        $this->assignShift();
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:16:00'));

        $response = $this->punch();

        $response->assertStatus(422);
        $response->assertJsonPath('success', false);
        $response->assertJsonPath('shift_state', 'late');
        $this->assertStringContainsString('Morning', $response->json('message'));
        $this->assertStringContainsString('09:15 AM', $response->json('message'));

        $this->assertSame(0, NewAttendanceRequest::query()->where('employeeId', $this->employeeId)->count());
    }

    /**
     * Check-out is never refused on the window: the officer already punched in,
     * and a closed window must not trap them on site. Lateness is recorded.
     */
    public function test_an_android_check_out_after_the_window_is_accepted_and_marked_late(): void
    {
        $this->assignShift();

        Carbon::setTestNow(Carbon::parse('2026-03-08 17:10:00'));
        $this->punch(['direction' => 'out'])->assertCreated();

        Carbon::setTestNow(Carbon::parse('2026-03-08 20:00:00'));
        $response = $this->punch(['direction' => 'out']);

        $response->assertCreated()->assertJsonPath('success', true);
        $this->assertTrue((bool) $response->json('request.outsideWindow'));

        $request = NewAttendanceRequest::query()->find((int) $response->json('request.id'));
        $this->assertNotNull($request);
        $this->assertTrue((bool) $request->outsideWindow);
    }

    /**
     * A check-out is not gated on the rota either: HR removing the shift must not
     * leave an officer unable to close the day.
     */
    public function test_an_android_check_out_without_a_shift_is_accepted(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-03-08 20:00:00'));

        $response = $this->punch(['direction' => 'out']);

        $response->assertCreated()->assertJsonPath('success', true);

        $request = NewAttendanceRequest::query()->find((int) $response->json('request.id'));
        $this->assertSame('no_shift', $request->integrityFlags['shift_state'] ?? null);
    }

    /**
     * Documented fail-open rule: an employee whose HR record has no approved
     * facility (or no shift) is never locked out of the app. The punch records
     * that it arrived without a shift so HR can clean the data up.
     */
    public function test_an_android_punch_without_a_shift_is_accepted_and_flagged(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-03-08 14:00:00'));

        $response = $this->punch();

        $response->assertCreated();
        $this->assertFalse((bool) $response->json('request.outsideWindow'));

        $request = NewAttendanceRequest::query()->find((int) $response->json('request.id'));
        $this->assertSame('no_shift', $request->integrityFlags['shift_state'] ?? null);
        $this->assertSame(0, (int) $request->lateMinutes);
    }

    /**
     * A terminal punch is evidence: it is accepted, and the lateness is written
     * onto the request for HR to see.
     */
    public function test_a_late_terminal_punch_is_accepted_and_marked(): void
    {
        $this->assignShift();
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:40:00'));

        $this->assertSame(1, $this->terminalPunch('2026-03-08 09:40:00'));

        $row = $this->latestTerminalRequest();
        $this->assertTrue((bool) $row->outsideWindow);
        $this->assertGreaterThanOrEqual(25, (int) $row->lateMinutes);
        $this->assertSame('terminal', $row->timeSource);
    }

    public function test_a_terminal_punch_inside_the_window_is_not_marked(): void
    {
        $this->assignShift();
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:05:00'));

        $this->assertSame(1, $this->terminalPunch('2026-03-08 09:05:00'));

        $row = $this->latestTerminalRequest();
        $this->assertFalse((bool) $row->outsideWindow);
        $this->assertSame(0, (int) $row->lateMinutes);
        $this->assertSame('terminal', $row->timeSource);
    }

    /**
     * No shift means no window: a punch from an employee without an approved
     * facility keeps `lateMinutes = 0` / `outsideWindow = false`.
     */
    public function test_a_terminal_punch_without_a_shift_is_not_marked(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-03-08 22:00:00'));

        $this->assertSame(1, $this->terminalPunch('2026-03-08 22:00:00'));

        $row = $this->latestTerminalRequest();
        $this->assertFalse((bool) $row->outsideWindow);
        $this->assertSame(0, (int) $row->lateMinutes);
        $this->assertSame('no_shift', $row->integrityFlags['shift_state'] ?? null);
    }

    public function test_the_mobile_shift_window_endpoint_describes_both_directions(): void
    {
        $this->assignShift();
        Carbon::setTestNow(Carbon::parse('2026-03-08 09:10:00'));

        $response = $this->withToken($this->token())
            ->getJson('/api/v1/mobile/shift-window');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('employee_id', $this->employeeId)
            ->assertJsonPath('shift.name', 'Morning')
            ->assertJsonPath('shift.start_time', '09:00:00')
            ->assertJsonPath('shift.end_time', '17:00:00')
            ->assertJsonPath('grace_minutes', 15)
            ->assertJsonPath('window.in.state', 'open')
            ->assertJsonPath('window.in.grace_minutes', 15)
            ->assertJsonPath('window.out.state', 'open');

        $this->assertNotNull($response->json('window.out.deadline'));
        $this->assertSame(config('app.timezone'), $response->json('timezone'));
    }

    public function test_the_shift_window_endpoint_reports_no_shift_as_null(): void
    {
        $this->withToken($this->token())
            ->getJson('/api/v1/mobile/shift-window')
            ->assertOk()
            ->assertJsonPath('shift', null)
            ->assertJsonPath('window.in.state', 'no_shift')
            ->assertJsonPath('window.out.state', 'no_shift');
    }

    public function test_the_integration_shift_window_endpoint_resolves_a_pin(): void
    {
        // Same guard family as GET /api/v1/integration/zkteco/resolve-pin/{pin}:
        // a tokenless call is allowed while integration.public_master_data is on.
        config(['integration.public_master_data' => true]);

        $this->assignShift();
        $this->terminalPunch('2026-03-08 09:05:00', 'zp');

        $this->getJson('/api/v1/integration/employee-shift-window?pin=zp')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('pin', 'zp')
            ->assertJsonPath('employee_id', $this->employeeId)
            ->assertJsonPath('shift.name', 'Morning')
            ->assertJsonPath('window.in.state', 'open');
    }
}
