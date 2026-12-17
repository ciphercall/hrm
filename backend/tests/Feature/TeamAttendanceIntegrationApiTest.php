<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Attendance\TeamAttendanceBulkReadService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TeamAttendanceIntegrationApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $user = User::factory()->create();
        config([
            'integration.service_token' => 'integration-test-token',
            'integration.service_user_id' => $user->id,
        ]);
    }

    public function test_integration_bulk_endpoints_require_auth(): void
    {
        $this->getJson('/api/v1/integration/attendance-details-bulk')->assertUnauthorized();
        $this->getJson('/api/v1/integration/attendance-logs-bulk')->assertUnauthorized();
        $this->getJson('/api/v1/integration/employee-attendance-meta')->assertUnauthorized();
        $this->getJson('/api/v1/integration/accessible-employee-ids')->assertUnauthorized();
    }

    public function test_service_token_without_user_id_is_rejected(): void
    {
        config(['integration.service_user_id' => null]);

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/attendance-details-bulk?employee_ids[]=42&start_date=2026-06-01&end_date=2026-06-30')
            ->assertUnauthorized();
    }

    public function test_attendance_details_bulk_validates_query_with_service_token(): void
    {
        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/attendance-details-bulk')
            ->assertStatus(422);
    }

    public function test_attendance_details_bulk_returns_403_when_no_accessible_employees(): void
    {
        $this->mock(TeamAttendanceBulkReadService::class, function ($mock): void {
            $mock->shouldReceive('filterToAccessibleEmployeeIds')
                ->once()
                ->andReturn([]);
        });

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/attendance-details-bulk?employee_ids[]=42&start_date=2026-06-01&end_date=2026-06-30')
            ->assertForbidden();
    }

    public function test_attendance_details_bulk_returns_payload_with_service_token(): void
    {
        $this->mock(TeamAttendanceBulkReadService::class, function ($mock): void {
            $mock->shouldReceive('filterToAccessibleEmployeeIds')
                ->once()
                ->andReturn([42]);
            $mock->shouldReceive('attendanceDetailsBulk')
                ->once()
                ->andReturn([
                    '42' => [
                        '2026-06-01' => [
                            'attDate' => '2026-06-01',
                            'inTime' => '2026-06-01 09:00:00',
                            'outTime' => '2026-06-01 18:00:00',
                            'workMinutes' => 540,
                            'lateMinutes' => 0,
                            'attendanceType' => 'present',
                        ],
                    ],
                ]);
        });

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/attendance-details-bulk?employee_ids[]=42&start_date=2026-06-01&end_date=2026-06-30')
            ->assertOk()
            ->assertJsonPath('message', 'Success!')
            ->assertJsonPath('data.byEmployee.42.2026-06-01.attendanceType', 'present');
    }

    public function test_attendance_logs_bulk_returns_payload_with_service_token(): void
    {
        $this->mock(TeamAttendanceBulkReadService::class, function ($mock): void {
            $mock->shouldReceive('filterToAccessibleEmployeeIds')
                ->once()
                ->andReturn([42]);
            $mock->shouldReceive('attendanceLogsBulk')
                ->once()
                ->andReturn([
                    '42' => [
                        '2026-06-01' => [
                            'first' => '2026-06-01 09:00:00',
                            'last' => '2026-06-01 18:00:00',
                        ],
                    ],
                ]);
        });

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/attendance-logs-bulk?employee_ids[]=42&start_date=2026-06-01&end_date=2026-06-30')
            ->assertOk()
            ->assertJsonPath('message', 'Success!')
            ->assertJsonPath('data.byEmployee.42.2026-06-01.first', '2026-06-01 09:00:00');
    }

    public function test_employee_attendance_meta_returns_payload_with_service_token(): void
    {
        $this->mock(TeamAttendanceBulkReadService::class, function ($mock): void {
            $mock->shouldReceive('filterToAccessibleEmployeeIds')
                ->once()
                ->andReturn([42]);
            $mock->shouldReceive('employeeAttendanceMeta')
                ->once()
                ->andReturn([
                    '42' => [
                        'employeeName' => 'Jane Doe (E001)',
                        'designationName' => 'Manager',
                        'joiningDate' => '2024-01-15',
                    ],
                ]);
        });

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/employee-attendance-meta?employee_ids[]=42')
            ->assertOk()
            ->assertJsonPath('message', 'Success!')
            ->assertJsonPath('data.42.employeeName', 'Jane Doe (E001)');
    }

    public function test_accessible_employee_ids_returns_payload_with_service_token(): void
    {
        $this->mock(TeamAttendanceBulkReadService::class, function ($mock): void {
            $mock->shouldReceive('accessibleEmployeeIds')
                ->once()
                ->andReturn([
                    'employeeIds' => [1, 2, 3],
                    'total' => 3,
                ]);
        });

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/accessible-employee-ids?sector_id=5&device_registered=1')
            ->assertOk()
            ->assertJsonPath('message', 'Success!')
            ->assertJsonPath('data.total', 3);
    }

    public function test_team_attendance_overlay_proxies_to_zkteco_with_query_and_bearer(): void
    {
        config(['integration.zkteco_base_url' => 'https://zkteco.test']);

        Http::fake([
            'https://zkteco.test/api/v1/team-attendance-details*' => Http::response([
                'message' => 'Success!',
                'data' => [
                    'employees' => [[
                        'employeeId' => 1904,
                        'dailyRows' => [[
                            'date' => '2026-11-21',
                            'inTime' => '2026-11-21 10:57:00',
                            'outTime' => '2026-11-21 15:08:00',
                            'device_type' => 'zkteco',
                            'device_identifier' => 'VGU6251500098',
                        ]],
                    ]],
                    'meta' => ['total' => 1, 'page' => 1, 'per_page' => 100, 'last_page' => 1],
                ],
            ], 200),
        ]);

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/team-attendance-details-zkteco?start_date=2026-11-17&end_date=2026-12-15&sector_id=1&page=1&per_page=100')
            ->assertOk()
            ->assertJsonPath('data.employees.0.employeeId', 1904)
            ->assertJsonPath('data.employees.0.dailyRows.0.inTime', '2026-11-21 10:57:00')
            ->assertJsonPath('data.employees.0.dailyRows.0.inDeviceType', 'zkteco')
            ->assertJsonPath('data.employees.0.dailyRows.0.inDeviceIdentifier', 'VGU6251500098')
            ->assertJsonPath('data.employees.0.dailyRows.0.outDeviceType', 'zkteco')
            ->assertJsonPath('data.employees.0.dailyRows.0.outDeviceIdentifier', 'VGU6251500098')
            // Valid 4h11m checkout survives the shared 2-minute rule.
            ->assertJsonPath('data.employees.0.dailyRows.0.outTime', '2026-11-21 15:08:00')
            ->assertJsonPath('data.employees.0.dailyRows.0.outDeviceMatch', 'unknown')
            ->assertJsonPath('data.employees.0.dailyRows.0.inDeviceMatch', 'unknown')
            // Breakdown summary keys are additive.
            ->assertJsonPath('data.employees.0.summary.totalCheckInCount', 1)
            ->assertJsonPath('data.employees.0.summary.zktecoHikvisionCheckInCount', 1)
            ->assertJsonPath('data.employees.0.summary.mobileCheckInCount', 0)
            ->assertJsonPath('data.employees.0.summary.outSectorCheckInCount', 0)
            ->assertJsonPath('data.employees.0.summary.incompleteAttendanceCount', 0)
            ->assertJsonPath('data.employees.0.summary.otherCheckInCount', 0);

        Http::assertSent(function ($request) {
            $query = [];
            parse_str((string) parse_url($request->url(), PHP_URL_QUERY), $query);

            return str_starts_with($request->url(), 'https://zkteco.test/api/v1/team-attendance-details?')
                && $request->hasHeader('Authorization', 'Bearer integration-test-token')
                && (string) ($query['include_placeholders'] ?? '') === '0'
                && (string) ($query['sector_id'] ?? '') === '1'
                && (string) ($query['start_date'] ?? '') === '2026-11-17'
                && (string) ($query['end_date'] ?? '') === '2026-12-15';
        });
    }

    public function test_team_attendance_overlay_clears_short_checkout_and_reports_incomplete_day(): void
    {
        config(['integration.zkteco_base_url' => 'https://zkteco.test']);

        Http::fake([
            'https://zkteco.test/api/v1/team-attendance-details*' => Http::response([
                'message' => 'Success!',
                'data' => [
                    'employees' => [[
                        'employeeId' => 1904,
                        'dailyRows' => [[
                            'date' => '2026-11-21',
                            'inTime' => '2026-11-21 10:57:00',
                            // 1m59s later: below the shared 2-minute checkout gap.
                            'outTime' => '2026-11-21 10:58:59',
                            'workMinutes' => 1,
                            'attendanceType' => 'Present',
                            'device_type' => 'zkteco',
                            'device_identifier' => 'VGU6251500098',
                        ]],
                    ]],
                    'meta' => ['total' => 1, 'page' => 1, 'per_page' => 100, 'last_page' => 1],
                ],
            ], 200),
        ]);

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/team-attendance-details-zkteco?start_date=2026-11-21&end_date=2026-11-21&sector_id=1&page=1&per_page=100')
            ->assertOk()
            ->assertJsonPath('data.employees.0.employeeId', 1904)
            ->assertJsonPath('data.employees.0.dailyRows.0.inTime', '2026-11-21 10:57:00')
            ->assertJsonPath('data.employees.0.dailyRows.0.inDeviceType', 'zkteco')
            ->assertJsonPath('data.employees.0.dailyRows.0.outTime', null)
            ->assertJsonPath('data.employees.0.dailyRows.0.outDeviceType', null)
            ->assertJsonPath('data.employees.0.dailyRows.0.outDeviceIdentifier', null)
            ->assertJsonPath('data.employees.0.dailyRows.0.workMinutes', 0)
            ->assertJsonPath('data.employees.0.dailyRows.0.outDeviceMatch', 'none')
            ->assertJsonPath('data.employees.0.summary.totalWorkingMinutes', 0)
            ->assertJsonPath('data.employees.0.summary.totalCheckInCount', 1)
            ->assertJsonPath('data.employees.0.summary.zktecoHikvisionCheckInCount', 1)
            ->assertJsonPath('data.employees.0.summary.incompleteAttendanceCount', 1);
    }

    public function test_team_attendance_overlay_requires_auth(): void
    {
        config(['integration.zkteco_base_url' => 'https://zkteco.test']);

        $this->getJson('/api/v1/team-attendance-details-zkteco?start_date=2026-11-17&end_date=2026-12-15')
            ->assertUnauthorized();
    }

    public function test_team_attendance_overlay_returns_502_when_zkteco_unreachable(): void
    {
        config(['integration.zkteco_base_url' => 'https://zkteco.test']);
        Http::fake(function () {
            throw new \RuntimeException('connection refused');
        });

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/team-attendance-details-zkteco?start_date=2026-11-17&end_date=2026-12-15')
            ->assertStatus(502)
            ->assertJsonPath('message', 'ZKTeco attendance overlay unavailable.');
    }
}
