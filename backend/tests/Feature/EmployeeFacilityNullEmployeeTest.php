<?php

namespace Tests\Feature;

use App\Http\Resources\EmployeeFacilityResource;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JWTAuth;
use Tests\TestCase;

class EmployeeFacilityNullEmployeeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $serviceUser = User::factory()->create(['isAdmin' => 1]);

        config([
            'integration.service_token' => 'integration-test-token',
            'integration.service_user_id' => $serviceUser->id,
            'integration.public_master_data' => true,
        ]);
    }

    public function test_resource_renders_fallback_when_employee_soft_deleted(): void
    {
        $employee = Employee::factory()->create([
            'first_name' => 'Jane',
            'last_name' => 'Doe',
            'emp_id' => 'emp-1001',
        ]);

        $facility = EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'status' => 'approved',
        ]);

        $employee->delete();

        $resolved = (new EmployeeFacilityResource($facility->fresh()))->resolve();

        $this->assertSame("Unknown Employee (#{$employee->id})", $resolved['employeeName']);
        $this->assertNull($resolved['employeeId']);
        $this->assertNull($resolved['employeeIdString']);
    }

    public function test_resource_renders_fallback_when_employee_id_null(): void
    {
        $facility = EmployeeFacility::factory()->create([
            'employeeId' => null,
            'status' => 'approved',
        ]);

        $resolved = (new EmployeeFacilityResource($facility))->resolve();

        $this->assertSame('Unknown Employee', $resolved['employeeName']);
        $this->assertNull($resolved['employeeId']);
        $this->assertNull($resolved['employeeIdString']);
    }

    public function test_empfacility_index_does_not_500_for_orphaned_employee(): void
    {
        EmployeeFacility::factory()->create([
            'employeeId' => null,
            'status' => 'approved',
        ]);

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/empfacility')
            ->assertOk()
            ->assertJsonPath('message', 'Success!');
    }

    public function test_tokenless_read_does_not_weaken_jwt_sector_scoping(): void
    {
        // The HRM SPA reads this endpoint with a JWT and must still be scoped to
        // the sectors its user manages. The tokenless relaxation must not leak
        // into that path.
        $user = User::factory()->create(['isAdmin' => 0, 'isSuperAdmin' => 0]);
        \App\Models\UserManagesSectors::query()->create(['userId' => $user->id, 'sectorId' => 10]);

        $inSector = Employee::factory()->create(['emp_id' => 'emp-8001']);
        $otherSector = Employee::factory()->create(['emp_id' => 'emp-8002']);

        EmployeeFacility::factory()->create([
            'employeeId' => $inSector->id,
            'sectorId' => 10,
            'status' => 'approved',
        ]);
        EmployeeFacility::factory()->create([
            'employeeId' => $otherSector->id,
            'sectorId' => 99,
            'status' => 'approved',
        ]);

        $response = $this->withToken(JWTAuth::fromUser($user))
            ->getJson('/api/v1/empfacility?status=approved&limit=1000');

        $response->assertOk();

        $empIds = array_column($response->json('data'), 'employeeIdString');
        $this->assertContains('emp-8001', $empIds);
        $this->assertNotContains('emp-8002', $empIds, 'A JWT read must stay scoped to the user\'s sectors.');
    }

    public function test_empfacility_index_is_readable_without_a_token(): void
    {
        // The ZKTeco companion app mirrors the approved facility rows as its
        // roster, and its deployment carries no service token. A tokenless read
        // must not dereference a missing user in the sector filter.
        $employee = Employee::factory()->create([
            'first_name' => 'Tokenless',
            'last_name' => 'Reader',
            'emp_id' => 'emp-7001',
        ]);

        EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'status' => 'approved',
        ]);

        $response = $this->getJson('/api/v1/empfacility?status=approved&limit=1000');

        $response->assertOk()->assertJsonPath('message', 'Success!');
        $this->assertNotEmpty($response->json('data'));
    }

    public function test_employees_options_skips_orphaned_employee(): void
    {
        $employee = Employee::factory()->create(['status' => 'approved']);

        EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'status' => 'approved',
        ]);

        EmployeeFacility::factory()->create([
            'employeeId' => null,
            'status' => 'approved',
        ]);

        $user = User::factory()->create(['isAdmin' => 1]);
        $token = JWTAuth::fromUser($user);

        $response = $this->withToken($token)->getJson('/api/v1/employees-options');

        $response->assertOk();

        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertSame($employee->id, $data[0]['id']);
    }
}
