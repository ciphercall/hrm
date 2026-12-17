<?php

namespace App\Services\ZKTeco;

use App\Models\Employee;
use App\Models\EmployeeDeviceSyncEvent;
use App\Models\EmployeeFacility;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/**
 * Tells the device platform (attendance.ciphercall.dev) that one employee was approved
 * or terminated. This app never touches a terminal: the device app owns the
 * devices, fans the change out, keeps the offline ones for its own cron and
 * returns a per-device report that the UI turns into a toast.
 *
 * Every event is written to `employee_device_sync_events` first, so a failed
 * HTTP call — the device app restarted, the tunnel down — is retried by
 * `hrm:retry-device-sync-events` instead of being lost.
 */
class EmployeeDeviceSyncNotifier
{
    public const EVENT_APPROVED = EmployeeDeviceSyncEvent::EVENT_APPROVED;

    public const EVENT_TERMINATED = EmployeeDeviceSyncEvent::EVENT_TERMINATED;

    /**
     * @return array{devices: list<array<string, mixed>>, summary: array<string, int>, request_id?: string, error?: string, reason?: string}
     */
    public function notify(Employee $employee, string $event): array
    {
        $event = $event === self::EVENT_TERMINATED ? self::EVENT_TERMINATED : self::EVENT_APPROVED;

        if (! (bool) config('integration.device_sync_enabled', true)) {
            return $this->emptyReport('disabled');
        }

        $baseUrl = rtrim(trim((string) config('integration.zkteco_base_url')), '/');

        if ($baseUrl === '') {
            return $this->emptyReport('no_base_url');
        }

        $requestId = (string) Str::uuid();

        $record = EmployeeDeviceSyncEvent::query()->create([
            'request_id' => $requestId,
            'employee_id' => (int) $employee->id,
            'event' => $event,
            'payload' => $this->payload($employee, $event, $requestId),
            'status' => EmployeeDeviceSyncEvent::STATUS_PENDING,
            'attempts' => 0,
        ]);

        return $this->deliver($record);
    }

    /**
     * POSTs one stored event. Used by the immediate notify and by the cron
     * sweep; the row is the retry state, so a redelivery reuses its request id
     * and the device app answers with the original per-device report.
     *
     * @return array{devices: list<array<string, mixed>>, summary: array<string, int>, request_id?: string, error?: string, reason?: string}
     */
    public function deliver(EmployeeDeviceSyncEvent $record): array
    {
        $baseUrl = rtrim(trim((string) config('integration.zkteco_base_url')), '/');

        if ($baseUrl === '') {
            $this->markPending($record, 'no_base_url');

            return $this->emptyReport('no_base_url', (string) $record->request_id);
        }

        $token = trim((string) config('integration.service_token'));

        // Laravel 8's HTTP client has no connectTimeout(); a short total timeout
        // keeps a dead device service from stalling the status-update request.
        $client = Http::timeout(max(1, (int) config('integration.device_sync_timeout', 5)))
            ->acceptJson();

        if ($token !== '') {
            $client = $client->withToken($token);
        }

        $record->attempts = (int) $record->attempts + 1;

        try {
            $response = $client->post($baseUrl.'/api/v1/integration/employee-device-sync', (array) $record->payload);
        } catch (Throwable $e) {
            $this->markPending($record, $e->getMessage());

            return $this->emptyReport('device_service_unreachable', (string) $record->request_id);
        }

        if (! $response->successful()) {
            $this->markPending($record, 'HTTP '.$response->status());

            Log::warning('employee_device_sync.rejected', [
                'employee_id' => $record->employee_id,
                'event' => $record->event,
                'status' => $response->status(),
                'attempt' => $record->attempts,
            ]);

            return $this->emptyReport('device_service_rejected', (string) $record->request_id);
        }

        $body = (array) ($response->json() ?? []);
        $devices = array_values((array) ($body['devices'] ?? []));

        $record->status = EmployeeDeviceSyncEvent::STATUS_SENT;
        $record->device_report = $devices;
        $record->last_error = null;
        $record->sent_at = now();
        $record->save();

        return [
            'devices' => $devices,
            'summary' => (array) ($body['summary'] ?? []),
            'request_id' => (string) $record->request_id,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Employee $employee, string $event, string $requestId): array
    {
        $name = trim(((string) ($employee->first_name ?? '')).' '.((string) ($employee->last_name ?? '')));

        return [
            'event' => $event,
            'request_id' => $requestId,
            'occurred_at' => now()->toDateTimeString(),
            'employee' => [
                'id' => (int) $employee->id,
                'emp_id' => $employee->emp_id,
                // The device platforms use the employee id as the terminal PIN.
                'pin' => (int) $employee->id,
                'name' => $name !== '' ? $name : 'Employee #'.$employee->id,
            ],
            'sector_id' => (int) (EmployeeFacility::query()->where('employeeId', $employee->id)->value('sectorId') ?? 0),
        ];
    }

    private function markPending(EmployeeDeviceSyncEvent $record, string $error): void
    {
        $record->status = EmployeeDeviceSyncEvent::STATUS_PENDING;
        $record->last_error = mb_substr($error, 0, 1000);
        $record->save();
    }

    /**
     * @return array{devices: list<array<string, mixed>>, summary: array<string, int>, request_id?: string, error?: string, reason?: string}
     */
    private function emptyReport(string $reason, ?string $requestId = null): array
    {
        $report = [
            'devices' => [],
            'summary' => ['updated' => 0, 'pending' => 0],
            'reason' => $reason,
        ];

        if ($requestId !== null) {
            $report['request_id'] = $requestId;
        }

        return $report;
    }
}
