<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\EmployeeDeviceSyncEvent;
use App\Services\ZKTeco\EmployeeDeviceSyncNotifier;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class EmployeeDeviceSyncNotifyTest extends TestCase
{
    // Transactional rather than RefreshDatabase: `migrate:fresh` cannot run on
    // this repo's migration chain (the 2024 crBy/appBy migration has both
    // columns commented out, so the 2025 attendance view migration fails on a
    // wiped database). This test only needs the already-migrated schema.
    use DatabaseTransactions;

    private const URL = 'https://device.test/api/v1/integration/employee-device-sync';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'integration.zkteco_base_url' => 'https://device.test',
            'integration.service_token' => 'device-sync-token',
            'integration.device_sync_enabled' => true,
            'integration.device_sync_timeout' => 5,
            'integration.device_sync_max_attempts' => 5,
            'integration.device_sync_expire_hours' => 24,
        ]);
    }

    public function test_an_approval_posts_one_event_and_stores_the_device_report(): void
    {
        Http::fake([self::URL => Http::response([
            'success' => true,
            'devices' => [
                ['device_id' => 1, 'device_name' => 'VGU1', 'device_type' => 'zkteco', 'status' => 'updated', 'reason' => null],
                ['device_id' => 2, 'device_name' => 'GR1', 'device_type' => 'hikvision', 'status' => 'pending', 'reason' => 'offline'],
            ],
            'summary' => ['updated' => 1, 'pending' => 1],
        ], 200)]);

        $employee = $this->employee();

        $report = app(EmployeeDeviceSyncNotifier::class)
            ->notify($employee, EmployeeDeviceSyncNotifier::EVENT_APPROVED);

        $this->assertSame(1, $report['summary']['updated']);
        $this->assertSame(1, $report['summary']['pending']);
        $this->assertCount(2, $report['devices']);

        Http::assertSent(function ($request) use ($employee): bool {
            return $request->url() === self::URL
                && $request->hasHeader('Authorization', 'Bearer device-sync-token')
                && $request['event'] === 'approved'
                && $request['employee']['id'] === $employee->id
                // The terminals use the employee id as the PIN.
                && $request['employee']['pin'] === $employee->id;
        });

        $event = EmployeeDeviceSyncEvent::query()->firstOrFail();
        $this->assertSame(EmployeeDeviceSyncEvent::STATUS_SENT, $event->status);
        $this->assertNotNull($event->sent_at);
        $this->assertNull($event->last_error);
    }

    public function test_a_rejected_post_stays_pending_and_the_cron_resends_it(): void
    {
        // First call rejected, the cron's second call accepted.
        Http::fakeSequence(self::URL)
            ->push(['message' => 'down'], 500)
            ->push(['success' => true, 'devices' => [], 'summary' => ['updated' => 0, 'pending' => 0]], 200);

        $employee = $this->employee();

        $report = app(EmployeeDeviceSyncNotifier::class)
            ->notify($employee, EmployeeDeviceSyncNotifier::EVENT_TERMINATED);

        $this->assertSame('device_service_rejected', $report['reason']);
        $this->assertSame(EmployeeDeviceSyncEvent::STATUS_PENDING, EmployeeDeviceSyncEvent::query()->firstOrFail()->status);

        $this->artisan('hrm:retry-device-sync-events')->assertExitCode(0);

        $event = EmployeeDeviceSyncEvent::query()->firstOrFail();
        $this->assertSame(EmployeeDeviceSyncEvent::STATUS_SENT, $event->status);
        $this->assertSame(2, $event->attempts);
    }

    public function test_the_disabled_flag_skips_the_call_entirely(): void
    {
        Http::fake();
        config(['integration.device_sync_enabled' => false]);

        $report = app(EmployeeDeviceSyncNotifier::class)
            ->notify($this->employee(), EmployeeDeviceSyncNotifier::EVENT_APPROVED);

        Http::assertNothingSent();
        $this->assertSame('disabled', $report['reason']);
        $this->assertSame(0, EmployeeDeviceSyncEvent::query()->count());
    }

    private function employee(): Employee
    {
        return Employee::query()->create([
            'emp_id' => 'emp-101',
            'first_name' => 'Rahim',
            'last_name' => 'Uddin',
            'status' => 'approved',
        ]);
    }
}
