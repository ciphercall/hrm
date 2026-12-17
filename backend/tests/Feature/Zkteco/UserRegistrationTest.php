<?php

namespace Tests\Feature\Zkteco;

use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\NewAttendanceDevice;
use App\Models\Sector;
use App\Models\ZktecoDeviceUser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_user_rejects_duplicate_create_for_same_device(): void
    {
        $sector = Sector::query()->create([
            'name' => 'Main Gate',
            'status' => 'approved',
        ]);

        $employee = Employee::factory()->create([
            'status' => 'approved',
        ]);

        EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'sectorId' => $sector->id,
            'status' => 'approved',
        ]);

        $device = NewAttendanceDevice::query()->create([
            'sectorId' => $sector->id,
            'deviceType' => 'zkteco',
            'deviceCode' => 'ZKT-01',
            'deviceIdentifier' => 'SN-001',
            'deviceName' => 'Main Gate Terminal',
            'status' => 'approved',
            'active' => true,
            'approvedAt' => now(),
        ]);

        ZktecoDeviceUser::query()->create([
            'device_sn' => $device->deviceIdentifier,
            'employeeId' => $employee->id,
            'pin' => $employee->id,
            'name' => trim(($employee->first_name ?? '') . ' ' . ($employee->last_name ?? '')),
            'privilege' => 0,
            'group_id' => 1,
            'disabled' => false,
        ]);

        $response = $this->postJson('/api/zkteco/register-user', [
            'sectorId' => $sector->id,
            'device_sn' => $device->deviceIdentifier,
            'employeeId' => $employee->id,
            'privilege' => 0,
            'group_id' => 1,
            'disabled' => false,
        ]);

        $response
            ->assertStatus(422)
            ->assertJsonValidationErrors(['employeeId']);

        $this->assertSame(
            'This employee is already registered on the selected ZKTeco device. Use Edit from the device user list if you need to sync updated details again.',
            $response->json('errors.employeeId.0')
        );
    }
}