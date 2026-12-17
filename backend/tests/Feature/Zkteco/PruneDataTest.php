<?php

namespace Tests\Feature\Zkteco;

use App\Models\ZktecoAccessEvent;
use App\Models\ZktecoRawLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PruneDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_prune_command_removes_old_raw_logs_and_old_access_events(): void
    {
        $oldRawLog = ZktecoRawLog::query()->create([
            'device_sn' => 'SN-OLD',
            'endpoint' => '/iclock/cdata',
            'method' => 'POST',
            'query_params' => ['table' => 'rtlog'],
            'raw_body' => 'pin=1',
        ]);
        $oldRawLog->forceFill([
            'created_at' => now()->subDays(45),
            'updated_at' => now()->subDays(45),
        ])->save();

        $recentRawLog = ZktecoRawLog::query()->create([
            'device_sn' => 'SN-NEW',
            'endpoint' => '/iclock/getrequest',
            'method' => 'GET',
            'raw_body' => '',
        ]);

        $oldAccessEvent = ZktecoAccessEvent::query()->create([
            'event_hash' => hash('sha256', 'old-event'),
            'raw_log_id' => $oldRawLog->id,
            'device_sn' => 'SN-OLD',
            'employee_id' => 1,
            'pin' => 1,
            'event_time' => now()->subDays(200),
            'event_code' => 0,
            'event_label' => 'Normal Punch Open',
            'event_category' => 'access',
            'door_number' => 1,
            'in_out_status' => 0,
            'in_out_label' => 'entry',
            'verify_type' => 15,
            'verify_label' => 'Face',
            'source' => 'rtlog',
        ]);

        $recentAccessEvent = ZktecoAccessEvent::query()->create([
            'event_hash' => hash('sha256', 'recent-event'),
            'raw_log_id' => $recentRawLog->id,
            'device_sn' => 'SN-NEW',
            'employee_id' => 2,
            'pin' => 2,
            'event_time' => now()->subDays(20),
            'event_code' => 0,
            'event_label' => 'Normal Punch Open',
            'event_category' => 'access',
            'door_number' => 1,
            'in_out_status' => 0,
            'in_out_label' => 'entry',
            'verify_type' => 15,
            'verify_label' => 'Face',
            'source' => 'rtlog',
        ]);

        $this->artisan('zkteco:prune-data', [
            '--raw-days' => 30,
            '--access-days' => 180,
            '--chunk' => 100,
        ])->assertExitCode(0);

        $this->assertDatabaseMissing('zkteco_raw_logs', ['id' => $oldRawLog->id]);
        $this->assertDatabaseHas('zkteco_raw_logs', ['id' => $recentRawLog->id]);

        $this->assertDatabaseMissing('zkteco_access_events', ['id' => $oldAccessEvent->id]);
        $this->assertDatabaseHas('zkteco_access_events', ['id' => $recentAccessEvent->id]);
    }
}