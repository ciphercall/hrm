<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\NewLeaveStock;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JWTAuth;
use Tests\TestCase;

class MobileLeaveBalanceFacilityTest extends TestCase
{
    use RefreshDatabase;

    private string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $admin = User::factory()->create(['isAdmin' => 1]);
        $this->token = JWTAuth::fromUser($admin);
    }

    public function test_mobile_signature_returns_single_total_leave_row_from_facility(): void
    {
        $employee = Employee::factory()->create();

        $facility = EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'tLeave' => '12.5',
            'status' => 'approved',
        ]);

        $response = $this->withToken($this->token)
            ->getJson('/api/v1/new-leave-stocks?employeeId='.$employee->id.'&limit=50');

        $response->assertOk();
        $response->assertJsonCount(1, 'data');
        $response->assertJsonPath('data.0.newLeaveType.leaveName', 'Total leave');
        $response->assertJsonPath('data.0.employee.id', $employee->id);

        $this->assertSame($facility->id, $response->json('data.0.id'));
        $this->assertSame((float) $facility->tLeave, (float) $response->json('data.0.balance'));
        $this->assertSame((float) $facility->tLeave, (float) $response->json('data.0.earned'));
        $this->assertSame(0.0, (float) $response->json('data.0.used'));
        $this->assertSame(0.0, (float) $response->json('data.0.adjusted'));
    }

    public function test_web_signature_returns_paginated_stock_ledger_unchanged(): void
    {
        $employee = Employee::factory()->create();

        EmployeeFacility::factory()->create([
            'employeeId' => $employee->id,
            'tLeave' => '12.5',
            'status' => 'approved',
        ]);

        $stock = NewLeaveStock::create([
            'employeeId' => $employee->id,
            'newLeaveYearId' => null,
            'newLeaveTypeId' => null,
            'earned' => 10,
            'used' => 2,
            'adjusted' => 0,
            'balance' => 8,
            'lastUpdated' => '2026-01-15',
        ]);

        $response = $this->withToken($this->token)->getJson(
            '/api/v1/new-leave-stocks?employeeId='.$employee->id
            .'&newLeaveYearId=&newLeaveTypeId=&startDate=&endDate=&page=1&limit=50'
        );

        $response->assertOk();
        $response->assertJsonCount(1, 'data');
        $response->assertJsonPath('data.0.id', $stock->id);

        $leaveNames = collect($response->json('data'))->pluck('newLeaveType.leaveName')->all();
        $this->assertNotContains('Total leave', $leaveNames);
    }

    public function test_mobile_signature_returns_empty_data_when_no_facility_row_exists(): void
    {
        $employee = Employee::factory()->create();

        $response = $this->withToken($this->token)
            ->getJson('/api/v1/new-leave-stocks?employeeId='.$employee->id.'&limit=50');

        $response->assertOk();
        $response->assertJsonCount(0, 'data');
        $this->assertSame([], $response->json('data'));
        $response->assertJsonPath('meta.total', 0);
    }
}
