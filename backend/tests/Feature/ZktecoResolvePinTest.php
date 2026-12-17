<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Designation;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\FaceRegistrationAndroid;
use App\Models\Sector;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ZktecoResolvePinTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        User::factory()->create();
        config([
            'integration.service_token' => 'integration-test-token',
            'integration.public_master_data' => true,
        ]);
    }

    public function test_resolves_employee_by_face_registration_pin(): void
    {
        $fixture = $this->seedEmployeeWithFacility();

        FaceRegistrationAndroid::query()->create([
            'employeeId' => $fixture['employee']->id,
            'sectorId' => $fixture['sector']->id,
            'zktecoPin' => '4',
            'status' => 'active',
            'isPrimary' => true,
        ]);

        $this->withToken('integration-test-token')
            ->getJson('/api/v1/integration/zkteco/resolve-pin/4')
            ->assertOk()
            ->assertJsonPath('data.employeeId', $fixture['employee']->id)
            ->assertJsonPath('data.name', 'Jane Doe')
            ->assertJsonPath('data.designation', 'Manager')
            ->assertJsonPath('data.department', 'HR')
            ->assertJsonPath('data.sectorId', $fixture['sector']->id);
    }

    public function test_resolves_employee_by_emp_id_when_pin_matches_suffix(): void
    {
        $fixture = $this->seedEmployeeWithFacility(empId: 'emp-1904');

        $this->getJson('/api/v1/integration/zkteco/resolve-pin/1904')
            ->assertOk()
            ->assertJsonPath('data.employeeId', $fixture['employee']->id)
            ->assertJsonPath('data.emp_id', 'emp-1904');
    }

    public function test_returns_404_when_pin_does_not_match_any_employee(): void
    {
        $this->getJson('/api/v1/integration/zkteco/resolve-pin/99999')
            ->assertNotFound();
    }

    /**
     * @return array{sector: Sector, employee: Employee}
     */
    private function seedEmployeeWithFacility(string $empId = 'emp-100'): array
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
            'emp_id' => $empId,
        ]);

        EmployeeFacility::query()->create([
            'employeeId' => $employee->id,
            'sectorId' => $sector->id,
            'departmentId' => $department->id,
            'designationId' => $designation->id,
            'status' => 'approved',
        ]);

        return ['sector' => $sector, 'employee' => $employee];
    }
}
