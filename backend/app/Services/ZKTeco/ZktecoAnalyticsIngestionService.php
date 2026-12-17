<?php

namespace App\Services\ZKTeco;

use App\Models\Employee;
use App\Models\ZktecoAccessEvent;
use App\Models\ZktecoDeviceStatus;
use App\Models\ZktecoRawLog;
use Illuminate\Support\Carbon;

class ZktecoAnalyticsIngestionService
{
    private array $employeeIdCache = [];

    public function ingestRtlog(ZktecoRawLog $rawLog): int
    {
        return $this->ingestAccessEvents($rawLog, 'rtlog');
    }

    public function ingestTransactionQuery(ZktecoRawLog $rawLog): int
    {
        $queryParams = is_array($rawLog->query_params) ? $rawLog->query_params : [];
        $tableName = strtolower((string) ($queryParams['tablename'] ?? ''));

        if ($tableName !== 'transaction') {
            return 0;
        }

        return $this->ingestAccessEvents($rawLog, 'querydata');
    }

    public function ingestRtstate(ZktecoRawLog $rawLog): int
    {
        $deviceSn = trim((string) $rawLog->device_sn);
        $body = trim((string) $rawLog->raw_body);

        if ($deviceSn === '' || $body === '') {
            return 0;
        }

        $lines = preg_split('/\r?\n/', $body) ?: [];
        $timestamp = now()->toDateTimeString();
        $rows = [];

        foreach ($lines as $line) {
            $fields = $this->parseTabFields(trim((string) $line));
            if (empty($fields)) {
                continue;
            }

            $statusTime = $this->normalizeEventTime($fields['time'] ?? null, $rawLog->created_at);
            $sensor = (string) ($fields['sensor'] ?? '');
            $relay = (string) ($fields['relay'] ?? '');
            $alarm = (string) ($fields['alarm'] ?? '');
            $door = (string) ($fields['door'] ?? '');

            $rows[] = [
                'status_hash' => hash('sha256', implode('|', [$deviceSn, $statusTime, $sensor, $relay, $alarm, $door])),
                'raw_log_id' => $rawLog->id,
                'device_sn' => $deviceSn,
                'status_time' => $statusTime,
                'sensor' => $sensor,
                'relay' => $relay,
                'alarm' => $alarm,
                'door' => $door,
                'source' => 'rtstate',
                'payload' => json_encode($fields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'recorded_at' => optional($rawLog->created_at)->toDateTimeString(),
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ];
        }

        if (empty($rows)) {
            return 0;
        }

        ZktecoDeviceStatus::query()->upsert(
            $rows,
            ['status_hash'],
            ['raw_log_id', 'status_time', 'sensor', 'relay', 'alarm', 'door', 'source', 'payload', 'recorded_at', 'updated_at']
        );

        return count($rows);
    }

    private function ingestAccessEvents(ZktecoRawLog $rawLog, string $source): int
    {
        $deviceSn = trim((string) $rawLog->device_sn);
        $body = trim((string) $rawLog->raw_body);

        if ($deviceSn === '' || $body === '') {
            return 0;
        }

        $lines = preg_split('/\r?\n/', $body) ?: [];
        $timestamp = now()->toDateTimeString();
        $rows = [];

        foreach ($lines as $line) {
            $fields = $this->parseDeviceEventFields(trim((string) $line));
            if (empty($fields) || ! $this->looksLikeAccessEventFields($fields)) {
                continue;
            }

            $eventTime = $this->normalizeEventTime($fields['time'] ?? null, $rawLog->created_at);
            $eventCode = (int) ($fields['event'] ?? 0);
            $verifyType = (int) ($fields['verifytype'] ?? 0);
            $pin = isset($fields['pin']) && is_numeric($fields['pin']) ? (int) $fields['pin'] : null;
            $doorNumber = isset($fields['eventaddr']) && is_numeric($fields['eventaddr'])
                ? (int) $fields['eventaddr']
                : 1;
            $inOutStatus = isset($fields['inoutstatus']) && is_numeric($fields['inoutstatus'])
                ? (int) $fields['inoutstatus']
                : 2;
            $eventIndex = isset($fields['index']) && is_numeric($fields['index'])
                ? (int) $fields['index']
                : null;
            $maskFlag = (string) ($fields['maskflag'] ?? '0');
            $temperature = isset($fields['temperature']) && is_numeric($fields['temperature'])
                ? round((float) $fields['temperature'], 2)
                : null;

            $rows[] = [
                'event_hash' => hash('sha256', implode('|', [
                    $deviceSn,
                    $eventTime,
                    (string) ($pin ?? 0),
                    (string) $eventCode,
                    (string) $verifyType,
                    (string) ($eventIndex ?? ''),
                    (string) $doorNumber,
                    (string) $inOutStatus,
                ])),
                'raw_log_id' => $rawLog->id,
                'device_sn' => $deviceSn,
                'employee_id' => $pin ? $this->resolveEmployeeId($pin) : null,
                'pin' => $pin,
                'event_time' => $eventTime,
                'event_code' => $eventCode,
                'event_label' => $this->eventLabel($eventCode),
                'event_category' => $this->eventCategory($eventCode),
                'door_number' => $doorNumber,
                'in_out_status' => $inOutStatus,
                'in_out_label' => $this->inOutLabel($inOutStatus),
                'verify_type' => $verifyType,
                'verify_label' => $this->verifyLabel($verifyType),
                'event_index' => $eventIndex,
                'mask_detected' => $maskFlag === '1',
                'mask_flag' => $maskFlag,
                'temperature' => $temperature,
                'source' => $source,
                'payload' => json_encode($fields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'recorded_at' => optional($rawLog->created_at)->toDateTimeString(),
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ];
        }

        if (empty($rows)) {
            return 0;
        }

        ZktecoAccessEvent::query()->upsert(
            $rows,
            ['event_hash'],
            [
                'raw_log_id',
                'employee_id',
                'pin',
                'event_time',
                'event_code',
                'event_label',
                'event_category',
                'door_number',
                'in_out_status',
                'in_out_label',
                'verify_type',
                'verify_label',
                'event_index',
                'mask_detected',
                'mask_flag',
                'temperature',
                'source',
                'payload',
                'recorded_at',
                'updated_at',
            ]
        );

        return count($rows);
    }

    private function resolveEmployeeId(int $pin): ?int
    {
        if (array_key_exists($pin, $this->employeeIdCache)) {
            return $this->employeeIdCache[$pin];
        }

        $employeeId = Employee::query()->whereKey($pin)->value('id');
        $this->employeeIdCache[$pin] = $employeeId ? (int) $employeeId : null;

        return $this->employeeIdCache[$pin];
    }

    private function normalizeEventTime($value, ?Carbon $fallback = null): string
    {
        if (is_string($value) && trim($value) !== '') {
            return Carbon::parse($value)->toDateTimeString();
        }

        return ($fallback ?: now())->toDateTimeString();
    }

    private function parseDeviceEventFields(string $line): array
    {
        $normalizedLine = preg_replace('/^transaction\s+/i', '', trim($line));
        $fields = $this->parseTabFields($normalizedLine);

        if (empty($fields) || isset($fields['time'])) {
            return $fields;
        }

        $timeSecond = trim((string) ($fields['time_second'] ?? ''));
        if ($timeSecond === '' || ! is_numeric($timeSecond)) {
            return $fields;
        }

        $eventTime = Carbon::create(1999, 7, 7, 0, 0, 0)->addSeconds((int) $timeSecond);

        return array_merge($fields, [
            'time' => $eventTime->format('Y-m-d H:i:s'),
            'event' => $fields['event'] ?? $fields['eventtype'] ?? null,
            'verifytype' => $fields['verifytype'] ?? $fields['verified'] ?? null,
            'inoutstatus' => $fields['inoutstatus'] ?? $fields['inoutstate'] ?? null,
            'eventaddr' => $fields['eventaddr'] ?? $fields['doorid'] ?? null,
            'index' => $fields['index'] ?? null,
        ]);
    }

    private function looksLikeAccessEventFields(array $fields): bool
    {
        if (! isset($fields['pin']) || trim((string) $fields['pin']) === '') {
            return false;
        }

        if (isset($fields['time']) && trim((string) $fields['time']) !== '') {
            return true;
        }

        if (isset($fields['time_second']) && is_numeric((string) $fields['time_second'])) {
            return true;
        }

        return false;
    }

    private function parseTabFields(string $body): array
    {
        if ($body === '') {
            return [];
        }

        $first = strtok($body, "\r\n");
        $parts = preg_split('/\t+/', (string) $first) ?: [];
        $fields = [];

        foreach ($parts as $part) {
            $part = trim((string) $part);
            if (! str_contains($part, '=')) {
                continue;
            }

            [$key, $val] = explode('=', $part, 2);
            $fields[strtolower(trim($key))] = trim($val);
        }

        return $fields;
    }

    private function eventLabel(int $code): string
    {
        return match ($code) {
            0 => 'Normal Punch Open',
            1 => 'Punch During Normal Open Period',
            2 => 'First Card Normal Open',
            3 => 'Multi-Card Open',
            4 => 'Emergency Password Open',
            5 => 'Door Open During Normal Open Period',
            8 => 'Remote Open',
            9 => 'Remote Close',
            23 => 'Press Fingerprint Open',
            26 => 'Card + Fingerprint Open',
            50 => 'Threat Alarm',
            51 => 'Entry Keypad Tamper Alarm',
            52 => 'Host Unit Tamper Alarm',
            53 => 'Verify Failed Alarm',
            54 => 'Forced Lock Alarm',
            55 => 'Anti-Passback Alarm',
            100 => 'Door Open',
            101 => 'Door Close',
            102 => 'Door Close (Timeout)',
            103 => 'Door Forced Open',
            104 => 'Door Held Too Long',
            200 => 'Normal Open Time Start',
            201 => 'Normal Open Time End',
            206 => 'Door Opened Correctly',
            220 => 'Auxiliary Output Open',
            221 => 'Auxiliary Output Close',
            default => "Unknown ({$code})",
        };
    }

    private function eventCategory(int $code): string
    {
        if ($code >= 0 && $code <= 49) {
            return 'access';
        }

        if ($code >= 50 && $code <= 99) {
            return 'alarm';
        }

        if ($code >= 100 && $code <= 199) {
            return 'door';
        }

        if ($code >= 200 && $code <= 255) {
            return 'system';
        }

        return 'other';
    }

    private function verifyLabel(int $type): string
    {
        return match ($type) {
            0 => 'Password',
            1 => 'Fingerprint',
            2 => 'Card',
            15 => 'Face',
            200 => 'System',
            default => 'Other',
        };
    }

    private function inOutLabel(int $status): string
    {
        return match ($status) {
            0 => 'entry',
            1 => 'exit',
            default => 'n/a',
        };
    }
}