<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Designation;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\Sector;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JWTAuth;
use Tests\TestCase;

class IntegrationMasterDataAuthTest extends TestCase
{
    use RefreshDatabase;

    private User $serviceUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->serviceUser = User::factory()->create();
        config([
            'integration.service_token' => 'integration-test-token',
            'integration.service_user_id' => $this->serviceUser->id,
            'integration.public_master_data' => true,
        ]);
    }

    public function test_jwt_user_can_access_allsectors(): void
    {
        Sector::query()->create([
            'name' => 'Head Office',
            'status' => 'approved',
            'isFarm' => 0,
        ]);

        $user = User::factory()->create();
        $token = JWTAuth::fromUser($user);

        $this->withToken($token)
            ->getJson('/api/v1/allsectors')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Head Office');
    }

    public function test_service_token_can_access_employee_searchinfo(): void
    {
        $fixture = $this->seedEmployeeSearchFixture();

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/getEmployeeListSearchinfo?sector_id='.$fixture['sector']->id)
            ->assertOk()
            ->assertJsonPath('data.0.first_name', 'Jane')
            ->assertJsonPath('data.0.department', 'HR')
            ->assertJsonPath('data.0.designation', 'Manager');
    }

    public function test_tokenless_access_works_on_master_data_routes_when_flag_enabled(): void
    {
        Sector::query()->create([
            'name' => 'Warehouse',
            'status' => 'approved',
            'isFarm' => 0,
        ]);

        $this->getJson('/api/v1/allsectors')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Warehouse');

        $fixture = $this->seedEmployeeSearchFixture();

        $this->getJson('/api/v1/getEmployeeListSearchinfo?sector_id='.$fixture['sector']->id)
            ->assertOk()
            ->assertJsonPath('data.0.first_name', 'Jane');

        Employee::factory()->create(['status' => 'approved']);

        $this->getJson('/api/v1/getemployeelisturl')
            ->assertOk()
            ->assertJsonStructure(['data']);
    }

    public function test_tokenless_master_data_works_without_service_user_id(): void
    {
        config([
            'integration.service_user_id' => null,
            'integration.public_master_data' => true,
        ]);

        Sector::query()->create([
            'name' => 'No Service User',
            'status' => 'approved',
            'isFarm' => 0,
        ]);

        $this->getJson('/api/v1/allsectors')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'No Service User');
    }

    public function test_tokenless_access_is_blocked_when_flag_disabled(): void
    {
        config(['integration.public_master_data' => false]);

        $this->getJson('/api/v1/allsectors')->assertUnauthorized();
        $this->getJson('/api/v1/getEmployeeListSearchinfo')->assertUnauthorized();
        $this->getJson('/api/v1/getemployeelisturl')->assertUnauthorized();
    }

    public function test_tokenless_access_does_not_open_other_integration_routes(): void
    {
        $this->getJson('/api/v1/empfacility')->assertUnauthorized();
        $this->getJson('/api/v1/team-attendance-details')->assertUnauthorized();
        $this->getJson('/api/v1/integration/attendance-details-bulk')->assertUnauthorized();
    }

    public function test_tokenless_searchinfo_strips_salary_fields(): void
    {
        $fixture = $this->seedEmployeeSearchFixture();

        $response = $this->getJson('/api/v1/getEmployeeListSearchinfo?sector_id='.$fixture['sector']->id);

        $response->assertOk();
        $row = $response->json('data.0');
        $this->assertArrayNotHasKey('gross_salary', $row);
        $this->assertArrayNotHasKey('join_date', $row);
    }

    public function test_jwt_searchinfo_may_include_salary_fields(): void
    {
        $fixture = $this->seedEmployeeSearchFixture();
        $user = User::factory()->create();
        $token = JWTAuth::fromUser($user);

        $response = $this->withToken($token)
            ->getJson('/api/v1/getEmployeeListSearchinfo?sector_id='.$fixture['sector']->id);

        $response->assertOk();
        $row = $response->json('data.0');
        $this->assertArrayHasKey('gross_salary', $row);
        $this->assertArrayHasKey('join_date', $row);
    }

    /**
     * @return array{sector: Sector, employee: Employee}
     */
    private function seedEmployeeSearchFixture(): array
    {
        $sector = Sector::query()->create([
            'name' => 'Head Office',
            'status' => 'approved',
        ]);

        $department = Department::query()->create(['name' => 'HR']);
        $designation = Designation::query()->create([
            'name' => 'Manager',
            'departmentId' => $department->id,
        ]);

        $employee = Employee::factory()->create([
            'status' => 'approved',
            'first_name' => 'Jane',
            'last_name' => 'Doe',
            'emp_id' => 'emp-1904',
        ]);

        EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'sectorId' => $sector->id,
            'departmentId' => $department->id,
            'designationId' => $designation->id,
            'status' => 'approved',
            'sGross' => 55000,
            'jDate' => '2024-01-01',
        ]);

        return [
            'sector' => $sector,
            'employee' => $employee,
        ];
    }
}
