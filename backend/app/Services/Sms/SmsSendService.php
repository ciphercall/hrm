<?php

namespace App\Services\Sms;

use App\Models\Employee;
use App\Models\SmsDealer;
use App\Models\SmsMessage;
use App\Models\SmsVendor;
use Illuminate\Support\Str;

class SmsSendService
{
    public function __construct(private SmsGatewayService $gateway)
    {
    }

    public function resolveRecipients(array $refs): array
    {
        $sendable = [];
        $skipped = [];

        foreach ($refs as $ref) {
            $type = strtolower(trim((string) ($ref['type'] ?? '')));
            $id = (int) ($ref['id'] ?? 0);
            $entity = $this->resolveEntity($type, $id);

            if ($entity === null) {
                $skipped[] = [
                    'type' => $type === '' ? 'unknown' : $type,
                    'id' => $id,
                    'name' => null,
                    'reason' => 'Recipient not found or not available for SMS.',
                ];

                continue;
            }

            $phone = $this->gateway->normalizePhone($entity['phone']);

            if ($phone === null) {
                $skipped[] = [
                    'type' => $type,
                    'id' => $id,
                    'name' => $entity['name'],
                    'reason' => 'Recipient has no valid mobile number on file.',
                ];

                continue;
            }

            $sendable[] = [
                'type' => $type,
                'id' => $id,
                'name' => $entity['name'],
                'phone' => $phone,
            ];
        }

        return ['sendable' => $sendable, 'skipped' => $skipped];
    }

    public function sendBatch(array $sendable, string $message, ?int $sentBy, array $skipped = []): array
    {
        $batchId = (string) Str::uuid();
        $segments = $this->gateway->segments($message);
        $chunkSize = max(1, (int) config('sms_send.chunk'));
        $rows = collect();
        $sent = 0;
        $failed = 0;
        $dryRun = false;

        foreach ($sendable as $recipient) {
            $rows->push(SmsMessage::create([
                'batchId' => $batchId,
                'recipientType' => $recipient['type'],
                'recipientId' => $recipient['id'],
                'recipientName' => $recipient['name'],
                'recipientPhone' => $recipient['phone'],
                'message' => $message,
                'segments' => $segments,
                'status' => 'pending',
                'sentBy' => $sentBy,
            ]));
        }

        foreach ($rows->chunk($chunkSize)->values() as $index => $chunk) {
            if ($index > 0) {
                usleep(150000);
            }

            foreach ($chunk as $row) {
                $result = $this->deliver((string) $row->recipientPhone, (string) $row->message);
                $status = $this->statusFor($result);
                $dryRun = $dryRun || (bool) ($result['dry_run'] ?? false);

                $row->update([
                    'status' => $status,
                    'providerStatus' => $result['status'],
                    'providerResponse' => $result['response'],
                    'errorMessage' => $result['error'],
                    'sentAt' => now(),
                ]);

                if ($status === 'failed') {
                    $failed++;
                } else {
                    $sent++;
                }
            }
        }

        foreach ($skipped as $item) {
            $rows->push(SmsMessage::create([
                'batchId' => $batchId,
                'recipientType' => $item['type'],
                'recipientId' => $item['id'],
                'recipientName' => $item['name'],
                'recipientPhone' => null,
                'message' => $message,
                'segments' => $segments,
                'status' => 'skipped',
                'errorMessage' => $item['reason'],
                'attempts' => 0,
                'sentBy' => $sentBy,
            ]));
        }

        return [
            'batchId' => $batchId,
            'total' => $rows->count(),
            'sent' => $sent,
            'failed' => $failed,
            'skipped' => count($skipped),
            'dryRun' => $dryRun,
            'rows' => $rows,
        ];
    }

    public function retry(SmsMessage $row): SmsMessage
    {
        $message = (string) $row->message;
        $phone = $this->gateway->normalizePhone($row->recipientPhone);

        if ($phone === null) {
            $entity = $this->resolveEntity((string) $row->recipientType, (int) $row->recipientId);
            $phone = $entity === null ? null : $this->gateway->normalizePhone($entity['phone']);
        }

        $attempts = (int) $row->attempts + 1;

        if ($phone === null) {
            $row->update([
                'attempts' => $attempts,
                'segments' => $this->gateway->segments($message),
                'status' => 'failed',
                'providerStatus' => null,
                'providerResponse' => null,
                'errorMessage' => 'Recipient has no valid mobile number on file.',
                'sentAt' => now(),
            ]);

            return $row->refresh();
        }

        $result = $this->deliver($phone, $message);

        $row->update([
            'recipientPhone' => $phone,
            'attempts' => $attempts,
            'segments' => $this->gateway->segments($message),
            'status' => $this->statusFor($result),
            'providerStatus' => $result['status'],
            'providerResponse' => $result['response'],
            'errorMessage' => $result['error'],
            'sentAt' => now(),
        ]);

        return $row->refresh();
    }

    private function resolveEntity(string $type, int $id): ?array
    {
        if ($id < 1) {
            return null;
        }

        if ($type === 'dealer') {
            $dealer = SmsDealer::query()->find($id);

            return $dealer === null
                ? null
                : ['name' => $dealer->displayLabel(), 'phone' => $dealer->phone];
        }

        if ($type === 'vendor') {
            $vendor = SmsVendor::query()->find($id);

            return $vendor === null
                ? null
                : ['name' => $vendor->displayLabel(), 'phone' => $vendor->phone];
        }

        if ($type === 'employee') {
            $employee = Employee::query()
                ->whereIn('status', ['approved', 'Approved'])
                ->find($id);

            if ($employee === null) {
                return null;
            }

            $name = trim(($employee->first_name ?? '').' '.($employee->last_name ?? ''));

            return [
                'name' => $name === '' ? 'Employee #'.$employee->id : $name,
                'phone' => $employee->phone_number,
            ];
        }

        return null;
    }

    private function deliver(string $phone, string $message): array
    {
        try {
            return $this->gateway->send($phone, $message);
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'dry_run' => false,
                'status' => null,
                'response' => null,
                'error' => $e->getMessage(),
            ];
        }
    }

    private function statusFor(array $result): string
    {
        if (! ($result['ok'] ?? false)) {
            return 'failed';
        }

        return ($result['dry_run'] ?? false) ? 'dry_run' : 'sent';
    }
}
