<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\Shift;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JWTAuth;
use Tests\TestCase;

/**
 * `GET /api/v1/get-my-info` carries the employee's shift window, which the
 * Android check-in flow needs to decide whether a self punch is still open.
 *
 * The endpoint also has a "do not rename or remove" contract with the app
 * (docs/MOBILE_ANDROID_ATTENDANCE.md), so the first test is a regression guard
 * as much as a feature test.
 */
class GetMyInfoTest extends TestCase
{
    use RefreshDatabase;

    private function loginAsEmployee(string $status = 'approved'): array
    {
        $employee = Employee::factory()->create();
        $user = User::factory()->create(['employeeId' => (string) $employee->id]);

        $facility = EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'status' => $status,
        ]);

        return [$user, $employee, $facility, JWTAuth::fromUser($user)];
    }


    private function shift(string $start, string $end = '17:00:00', string $name = 'General'): Shift
    {
        return Shift::create([
            'shiftName' => $name,
            'startTime' => $start,
            'endTime' => $end,
        ]);
    }

    public function test_returns_shift_times_for_the_approved_facility(): void
    {
        [$user, $employee, $facility, $token] = $this->loginAsEmployee();

        $shift = $this->shift('09:00:00', '17:00:00', 'General');
        $facility->forceFill(['shiftId' => $shift->id])->save();

        $response = $this->withToken($token)->getJson('/api/v1/get-my-info');

        $response->assertOk();
        $response->assertJsonPath('user.shift_start_time', '09:00:00');
        $response->assertJsonPath('user.shift_end_time', '17:00:00');
        $response->assertJsonPath('user.shift_name', 'General');
        $response->assertJsonPath('user.current_facility.shift.id', $shift->id);
    }

    public function test_keeps_the_existing_profile_keys(): void
    {
        [$user, $employee, $facility, $token] = $this->loginAsEmployee();

        $response = $this->withToken($token)->getJson('/api/v1/get-my-info');

        $response->assertOk();
        $response->assertJsonPath('message', 'User get successfully');
        $response->assertJsonPath('user.id', $user->id);
        $response->assertJsonStructure([
            'user' => [
                'id',
                'name',
                'email',
                'employee_id',
                'designation',
                'department',
                'sector',
                'joiningDate',
                'phone',
                'permissions',
                'roles2',
                'face_registration',
                'current_facility',
                'shift_start_time',
                'shift_end_time',
                'shift_name',
            ],
        ]);
    }

    public function test_shift_times_are_null_when_the_facility_has_no_shift(): void
    {
        [$user, $employee, $facility, $token] = $this->loginAsEmployee();
        $facility->forceFill(['shiftId' => null])->save();

        $response = $this->withToken($token)->getJson('/api/v1/get-my-info');

        $response->assertOk();
        $response->assertJsonPath('user.shift_start_time', null);
        $response->assertJsonPath('user.shift_end_time', null);
        $response->assertJsonPath('user.shift_name', null);
    }

    public function test_shift_times_are_null_when_the_employee_has_no_facility(): void
    {
        $employee = Employee::factory()->create();
        $user = User::factory()->create(['employeeId' => (string) $employee->id]);

        $response = $this->withToken(JWTAuth::fromUser($user))->getJson('/api/v1/get-my-info');

        $response->assertOk();
        $response->assertJsonPath('user.shift_start_time', null);
    }

    /**
     * HR writes `approved` in lowercase, but older rows were saved as
     * `Approved`. The punch workflow accepts both, so the profile must too —
     * otherwise a user could check in but the app would never know their shift.
     */
    public function test_resolves_a_capitalised_approved_status(): void
    {
        [$user, $employee, $facility, $token] = $this->loginAsEmployee('Approved');

        $shift = $this->shift('09:00:00');
        $facility->forceFill(['shiftId' => $shift->id])->save();

        $response = $this->withToken($token)->getJson('/api/v1/get-my-info');

        $response->assertOk();
        $response->assertJsonPath('user.shift_start_time', '09:00:00');
    }
}
