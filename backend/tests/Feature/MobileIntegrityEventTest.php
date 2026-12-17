<?php

namespace Tests\Feature;

use App\Models\MobileIntegrityEvent;
use App\Models\NewAttendanceDevice;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use JWTAuth;
use Tests\Support\BiometricTestHelpers;
use Tests\TestCase;

/**
 * Integrity reports are stored as evidence, and the device they name is flagged
 * in the registry without losing the meta keys the registry already keeps.
 */
class MobileIntegrityEventTest extends TestCase
{
    use DatabaseTransactions;
    use BiometricTestHelpers;

    private string $token;
    private int $employeeId;
    private string $deviceIdentifier;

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
        $this->token = JWTAuth::fromUser($user);
        $this->deviceIdentifier = 'integrity-device-' . Str::lower(Str::random(6));
    }

    private function report(array $overrides = [])
    {
        return $this->withToken($this->token)->postJson('/api/v1/mobile/integrity-events', array_merge([
            'type' => 'gps_mock',
            'deviceIdentifier' => $this->deviceIdentifier,
            'deviceName' => 'Pixel 8',
            'detail' => ['provider' => 'fake_gps'],
            'clientInternetTime' => '2026-03-08T09:10:00+06:00',
            'deviceTime' => '2026-03-08T09:09:00+06:00',
        ], $overrides));
    }

    private function device(): NewAttendanceDevice
    {
        return NewAttendanceDevice::query()->create([
            'deviceType' => 'android',
            'deviceCode' => 'ANDROID-' . Str::upper(Str::random(8)),
            'deviceIdentifier' => $this->deviceIdentifier,
            'deviceName' => 'Pixel 8',
            'active' => true,
            'status' => 'pending',
            'meta' => ['source' => 'android'],
        ]);
    }

    public function test_an_integrity_event_is_stored(): void
    {
        $response = $this->report();

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $this->assertIsInt($response->json('id'));
        $this->assertNotNull($response->json('recorded_at'));

        $event = MobileIntegrityEvent::query()->find((int) $response->json('id'));

        $this->assertNotNull($event);
        $this->assertSame($this->employeeId, (int) $event->employeeId);
        $this->assertSame($this->deviceIdentifier, $event->deviceIdentifier);
        $this->assertSame('gps_mock', $event->type);
        $this->assertSame('fake_gps', $event->detail['provider'] ?? null);
        $this->assertSame('Pixel 8', $event->detail['device_name'] ?? null);
    }

    public function test_reporting_an_event_flags_the_registry_device_and_keeps_other_meta(): void
    {
        $device = $this->device();

        $this->report(['type' => 'mock_location_app'])->assertOk();

        $device->refresh();
        $meta = $device->meta;

        $this->assertIsArray($meta);
        $this->assertSame('android', $meta['source'] ?? null);
        $this->assertArrayHasKey('integrityFlaggedAt', $meta);
        $this->assertNotEmpty($meta['integrityFlaggedAt']);
    }

    public function test_an_unknown_type_is_rejected(): void
    {
        $this->report(['type' => 'always_be_honest'])
            ->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertSame(0, $this->events());
    }

    public function test_a_device_identifier_is_required(): void
    {
        $this->withToken($this->token)
            ->postJson('/api/v1/mobile/integrity-events', ['type' => 'clock_jump'])
            ->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertSame(0, $this->events());
    }

    private function events(): int
    {
        return MobileIntegrityEvent::query()->where('employeeId', $this->employeeId)->count();
    }
}
