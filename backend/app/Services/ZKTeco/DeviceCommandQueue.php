<?php

namespace App\Services\ZKTeco;

use App\Models\ZktecoAccessEvent;
use App\Models\ZktecoDeviceCommand;
use App\Models\ZktecoDeviceUser;
use App\Models\ZktecoRawLog;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DeviceCommandQueue
{
    public function queueUserRegistration(array $payload): ZktecoDeviceUser
    {
        $deviceSn = trim((string) $payload['device_sn']);
        $pin = (int) $payload['pin'];

        $this->settleSupersededDeleteCommands($deviceSn, $pin, 'superseded-by-user-registration');

        $user = ZktecoDeviceUser::firstOrNew([
            'device_sn' => $deviceSn,
            'pin' => $pin,
        ]);

        $user->name = (string) $payload['name'];
        $user->employeeId = isset($payload['employeeId']) && is_numeric($payload['employeeId'])
            ? (int) $payload['employeeId']
            : $user->employeeId;
        $user->privilege = (int) ($payload['privilege'] ?? 0);
        $user->card_no = $payload['card_no'] ?? null;
        $user->group_id = (int) ($payload['group_id'] ?? 1);
        $user->disabled = (bool) ($payload['disabled'] ?? false);

        if (array_key_exists('device_password', $payload)) {
            $password = trim((string) ($payload['device_password'] ?? ''));
            if ($password !== '') {
                $user->device_password = $password;
            } elseif (! $user->exists) {
                $user->device_password = null;
            }
        }

        if (array_key_exists('face_template', $payload)) {
            $user->face_template = $payload['face_template'];
        }
        if (array_key_exists('fingerprint_template', $payload)) {
            $user->fingerprint_template = $payload['fingerprint_template'];
        }

        $user->save();

        DB::transaction(function () use ($user, $pin) {
            $this->queueCommand($user->device_sn, 'getrequest', $this->buildUserCommand($user), $pin);
            $this->queueCommand($user->device_sn, 'service_control', $this->buildUserCommand($user), $pin);

            if (! empty($user->face_template)) {
                $this->queueCommand($user->device_sn, 'getrequest', $this->buildFaceCommand($user), $pin);
                $this->queueCommand($user->device_sn, 'service_control', $this->buildFaceCommand($user), $pin);
            }

            if (! empty($user->fingerprint_template)) {
                $this->queueCommand($user->device_sn, 'getrequest', $this->buildFingerprintCommand($user), $pin);
                $this->queueCommand($user->device_sn, 'service_control', $this->buildFingerprintCommand($user), $pin);
            }

            $this->queueUsersQuery($user->device_sn);
        });

        return $user;
    }

    public function queueUserDeletion(ZktecoDeviceUser $user): void
    {
        DB::transaction(function () use ($user) {
            $deleteCommands = $this->buildDeleteUserCommands((int) $user->pin);

            foreach ($deleteCommands as $deleteCommand) {
                $this->queueCommand($user->device_sn, 'getrequest', $deleteCommand, (int) $user->pin);
                $this->queueCommand($user->device_sn, 'service_control', $deleteCommand, (int) $user->pin);
            }
        });
    }

    public function queueUsersQuery(string $deviceSn): void
    {
        $deviceSn = trim($deviceSn);
        if ($deviceSn === '') {
            return;
        }

        DB::transaction(function () use ($deviceSn) {
            $query = 'DATA QUERY tablename=user,fielddesc=*,filter=*';
            $this->queueQueryCommand($deviceSn, 'getrequest', $query);
            $this->queueQueryCommand($deviceSn, 'service_control', $query);
        });
    }

    public function queueTransactionsQuery(string $deviceSn): void
    {
        $deviceSn = trim($deviceSn);
        if ($deviceSn === '') {
            return;
        }

        DB::transaction(function () use ($deviceSn) {
            $query = 'DATA QUERY tablename=transaction,fielddesc=*,filter=*';
            $this->queueQueryCommand($deviceSn, 'getrequest', $query);
            $this->queueQueryCommand($deviceSn, 'service_control', $query);
        });
    }

    public function queueUsersQueryIfStale(string $deviceSn, ?int $cooldownSeconds = null): void
    {
        $deviceSn = trim($deviceSn);
        if ($deviceSn === '') {
            return;
        }

        if (! config('zkteco.dashboard.auto_queue_user_queries', false)) {
            return;
        }

        $cooldownSeconds = $cooldownSeconds ?? (int) config('zkteco.dashboard.user_query_cooldown_seconds', 3600);

        $cutoff = now()->subSeconds(max(1, $cooldownSeconds));

        if (! $this->hasRecentQueryCommand($deviceSn, 'DATA QUERY tablename=user,fielddesc=*,filter=*', $cutoff)) {
            $this->queueUsersQuery($deviceSn);
        }
    }

    public function queueTransactionsQueryIfRtlogStale(
        string $deviceSn,
        ?int $rtlogStaleSeconds = null,
        ?int $cooldownSeconds = null
    ): void {
        $deviceSn = trim($deviceSn);
        if ($deviceSn === '') {
            return;
        }

        $rtlogStaleSeconds = $rtlogStaleSeconds ?? (int) config('zkteco.dashboard.transaction_query_stale_seconds', 300);
        $cooldownSeconds = $cooldownSeconds ?? (int) config('zkteco.dashboard.transaction_query_cooldown_seconds', 900);
        $recentActivityCutoff = now()->subSeconds(max(1, $rtlogStaleSeconds));

        $hasRecentCredentialRtlog = ZktecoAccessEvent::query()
            ->where('device_sn', $deviceSn)
            ->where('source', 'rtlog')
            ->where('event_category', 'access')
            ->whereNotNull('pin')
            ->where('pin', '>', 0)
            ->where('event_time', '>=', $recentActivityCutoff)
            ->exists();

        $hasRecentTransactionUpload = ZktecoRawLog::query()
            ->where('device_sn', $deviceSn)
            ->where('endpoint', '/iclock/querydata')
            ->where('method', 'POST')
            ->where('ip', '!=', '127.0.0.1')
            ->where('created_at', '>=', $recentActivityCutoff)
            ->where(function ($query) {
                $query
                    ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(query_params, '$.tablename')) = 'transaction'")
                    ->orWhere(function ($inner) {
                        $inner
                            ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(query_params, '$.type')) = 'tabledata'")
                            ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(query_params, '$.tablename')) = 'transaction'");
                    });
            })
            ->exists();

        if ($hasRecentCredentialRtlog || $hasRecentTransactionUpload) {
            return;
        }

        $cutoff = now()->subSeconds(max(1, $cooldownSeconds));

        if (! $this->hasRecentQueryCommand($deviceSn, 'DATA QUERY tablename=transaction,fielddesc=*,filter=*', $cutoff)) {
            $this->queueTransactionsQuery($deviceSn);
        }
    }

    public function pullPendingCommands(string $deviceSn, string $channel, int $limit = 3): array
    {
        $commands = ZktecoDeviceCommand::query()
            ->where('device_sn', $deviceSn)
            ->where('channel', $channel)
            ->where('status', 'pending')
            ->orderBy('id')
            ->limit($limit)
            ->get();

        $lines = [];

        foreach ($commands as $command) {
            $cmdId = $this->nextCmdId((int) $command->id);
            $line = str_replace('{CMDID}', (string) $cmdId, $command->command_template);

            $command->update([
                'cmd_id' => $cmdId,
                'status' => 'sent',
                'sent_at' => now(),
            ]);

            $lines[] = $line;
        }

        return $lines;
    }

    public function markAcknowledgedPayload(string $rawPayload): void
    {
        $acknowledgements = $this->parseAcknowledgementPayload($rawPayload);

        if (empty($acknowledgements)) {
            return;
        }

        foreach ($acknowledgements as $acknowledgement) {
            $this->markAcknowledgedResult(
                (int) $acknowledgement['cmd_id'],
                (bool) $acknowledgement['is_success'],
                (string) $acknowledgement['payload']
            );
        }
    }

    private function markAcknowledgedResult(int $cmdId, bool $isSuccess, string $rawPayload): void
    {
        if (! $cmdId) {
            return;
        }

        ZktecoDeviceCommand::query()
            ->where('cmd_id', $cmdId)
            ->where('status', 'sent')
            ->update([
                'status' => $isSuccess ? 'acked' : 'failed',
                'ack_payload' => $rawPayload,
                'acknowledged_at' => now(),
            ]);

        $processedCommands = ZktecoDeviceCommand::query()
            ->where('cmd_id', $cmdId)
            ->whereIn('status', ['acked', 'failed'])
            ->get();

        $devicesToReconcile = $processedCommands
            ->filter(function ($command) {
                $template = (string) $command->command_template;
                return str_contains($template, 'DATA UPDATE user') || $this->isUserDeleteCommand($template);
            })
            ->pluck('device_sn')
            ->filter(fn ($sn) => is_string($sn) && trim($sn) !== '')
            ->unique()
            ->values();

        if (! $isSuccess) {
            foreach ($devicesToReconcile as $deviceSn) {
                $this->queueUsersQuery((string) $deviceSn);
            }
            return;
        }

        $ackedCommands = $processedCommands->where('status', 'acked');

        foreach ($ackedCommands as $ackedCommand) {
            ZktecoDeviceCommand::query()
                ->where('device_sn', $ackedCommand->device_sn)
                ->where('pin', $ackedCommand->pin)
                ->where('command_template', $ackedCommand->command_template)
                ->where('id', '!=', $ackedCommand->id)
                ->whereIn('status', ['pending', 'sent'])
                ->update([
                    'status' => 'acked',
                    'ack_payload' => '[cross-channel-acked] ' . $rawPayload,
                    'acknowledged_at' => now(),
                ]);

            if ($this->isUserDeleteCommand((string) $ackedCommand->command_template)) {
                $this->settleRelatedDeleteCommands(
                    (string) $ackedCommand->device_sn,
                    (int) $ackedCommand->pin,
                    $rawPayload
                );
                $this->queueUsersQuery((string) $ackedCommand->device_sn);
            }
        }

        foreach ($devicesToReconcile as $deviceSn) {
            $this->queueUsersQuery((string) $deviceSn);
        }
    }

    /**
     * Get all commands for a specific user on a device, with enriched metadata.
     */
    public function getCommandsForUser(string $deviceSn, int $pin): Collection
    {
        return ZktecoDeviceCommand::where('device_sn', $deviceSn)
            ->where('pin', $pin)
            ->orderBy('id')
            ->get()
            ->map(function ($cmd) {
                return [
                    'id' => $cmd->id,
                    'channel' => $cmd->channel,
                    'command' => $this->summarizeCommand($cmd->command_template),
                    'type' => $this->classifyCommand($cmd->command_template),
                    'cmd_id' => $cmd->cmd_id,
                    'status' => $cmd->status,
                    'sent_at' => $cmd->sent_at?->toDateTimeString(),
                    'acknowledged_at' => $cmd->acknowledged_at?->toDateTimeString(),
                    'created_at' => $cmd->created_at->toDateTimeString(),
                ];
            });
    }

    private function queueCommand(string $deviceSn, string $channel, string $commandBody, ?int $pin = null): void
    {
        ZktecoDeviceCommand::create([
            'device_sn' => $deviceSn,
            'pin' => $pin,
            'channel' => $channel,
            'command_template' => 'C:{CMDID}:' . $commandBody,
            'status' => 'pending',
        ]);
    }

    private function queueQueryCommand(string $deviceSn, string $channel, string $commandBody): void
    {
        $this->expireStaleActiveCommands($deviceSn, $channel, $commandBody);

        if ($this->hasActiveCommand($deviceSn, $channel, $commandBody)) {
            return;
        }

        $this->queueCommand($deviceSn, $channel, $commandBody, null);
    }

    private function buildUserCommand(ZktecoDeviceUser $user): string
    {
        $name = $this->sanitizeTabValue($user->name);
        $card = $this->sanitizeTabValue((string) ($user->card_no ?? ''));
        $password = trim((string) ($user->device_password ?? ''));
        $passwordSegment = $password !== ''
            ? "\tPassword=" . $this->sanitizeTabValue($password)
            : '';

        return "DATA UPDATE user\tPin={$user->pin}\tName={$name}\tPrivilege={$user->privilege}\tCardNo={$card}{$passwordSegment}\tGroup={$user->group_id}\tDisable=" . ($user->disabled ? '1' : '0');
    }

    private function buildFaceCommand(ZktecoDeviceUser $user): string
    {
        $face = $this->sanitizeTabValue((string) $user->face_template);

        return "DATA UPDATE biophoto\tPin={$user->pin}\tContent={$face}";
    }

    private function buildFingerprintCommand(ZktecoDeviceUser $user): string
    {
        $template = $this->sanitizeTabValue((string) $user->fingerprint_template);

        return "DATA UPDATE biodata\tPin={$user->pin}\tFingerID=0\tTemplate={$template}";
    }

    private function buildDeleteUserCommands(int $pin): array
    {
        return [
            "DATA DELETE tablename=user,filter=pin={$pin}",
            "DATA DELETE tablename=user,filter=Pin={$pin}",
            "DATA DELETE user\tPin={$pin}",
            "DELETE USER\tPin={$pin}",
            "DeleteUser\tPin={$pin}",
        ];
    }

    private function sanitizeTabValue(string $value): string
    {
        return trim(str_replace(["\t", "\r", "\n"], ' ', $value));
    }

    private function parseAcknowledgementPayload(string $rawPayload): array
    {
        $payload = trim($rawPayload);
        if ($payload === '') {
            return [];
        }

        $results = [];
        $lines = preg_split('/\r?\n/', $payload) ?: [];

        foreach ($lines as $line) {
            $line = trim((string) $line);
            if ($line === '') {
                continue;
            }

            if (! preg_match('/(?:^|[&\s])ID=(\d+)/i', $line, $idMatch)) {
                continue;
            }

            preg_match('/(?:^|[&\s])Return=(-?\d+)/i', $line, $returnMatch);
            preg_match('/(?:^|[&\s])CMD=([^\r\n]+)/i', $line, $commandMatch);

            $returnCode = isset($returnMatch[1]) ? (int) $returnMatch[1] : null;
            $commandName = strtoupper(trim((string) ($commandMatch[1] ?? '')));

            $results[] = [
                'cmd_id' => (int) $idMatch[1],
                'is_success' => $this->isSuccessfulAcknowledgement($commandName, $returnCode),
                'payload' => $line,
            ];
        }

        return $results;
    }

    private function isSuccessfulAcknowledgement(string $commandName, ?int $returnCode): bool
    {
        if ($returnCode === null) {
            return false;
        }

        if ($commandName === 'DATA QUERY') {
            return $returnCode >= 0;
        }

        return $returnCode === 0;
    }

    private function nextCmdId(int $commandRowId): int
    {
        $timeComponent = (int) now()->format('His');
        $suffix = $commandRowId % 1000;

        return ($timeComponent * 1000) + $suffix;
    }

    private function summarizeCommand(string $template): string
    {
        $cmd = preg_replace('/^C:\{CMDID\}:/', '', $template);
        if (strlen($cmd) > 100) {
            return substr($cmd, 0, 100) . '…';
        }
        return $cmd;
    }

    private function classifyCommand(string $template): string
    {
        if (str_contains($template, 'DATA UPDATE user')) return 'user_sync';
        if (str_contains($template, 'DATA QUERY tablename=user')) return 'user_query';
        if (str_contains($template, 'DATA QUERY tablename=transaction')) return 'transaction_query';
        if (str_contains($template, 'DATA UPDATE biophoto')) return 'face_push';
        if (str_contains($template, 'DATA UPDATE biodata')) return 'fingerprint_push';
        if ($this->isUserDeleteCommand($template)) return 'user_delete';
        return 'other';
    }

    private function hasRecentQueryCommand(string $deviceSn, string $commandBody, $cutoff): bool
    {
        return ZktecoDeviceCommand::query()
            ->where('device_sn', $deviceSn)
            ->where('command_template', 'like', '%' . $commandBody . '%')
            ->where(function ($query) use ($cutoff) {
                $query->where('created_at', '>=', $cutoff)
                    ->orWhere('sent_at', '>=', $cutoff)
                    ->orWhere('acknowledged_at', '>=', $cutoff);
            })
            ->exists();
    }

    private function hasActiveCommand(string $deviceSn, string $channel, string $commandBody): bool
    {
        return ZktecoDeviceCommand::query()
            ->where('device_sn', $deviceSn)
            ->where('channel', $channel)
            ->where('command_template', 'C:{CMDID}:' . $commandBody)
            ->whereIn('status', ['pending', 'sent'])
            ->exists();
    }

    private function expireStaleActiveCommands(string $deviceSn, string $channel, string $commandBody): void
    {
        $expireAfterSeconds = (int) config('zkteco.dashboard.query_command_expire_seconds', 120);
        $cutoff = now()->subSeconds(max(1, $expireAfterSeconds));

        ZktecoDeviceCommand::query()
            ->where('device_sn', $deviceSn)
            ->where('channel', $channel)
            ->where('command_template', 'C:{CMDID}:' . $commandBody)
            ->whereIn('status', ['pending', 'sent'])
            ->where(function ($query) use ($cutoff) {
                $query->where(function ($inner) use ($cutoff) {
                    $inner->where('status', 'pending')
                        ->where('created_at', '<', $cutoff);
                })->orWhere(function ($inner) use ($cutoff) {
                    $inner->where('status', 'sent')
                        ->where(function ($sentQuery) use ($cutoff) {
                            $sentQuery->where('sent_at', '<', $cutoff)
                                ->orWhere(function ($fallback) use ($cutoff) {
                                    $fallback->whereNull('sent_at')
                                        ->where('created_at', '<', $cutoff);
                                });
                        });
                });
            })
            ->get()
            ->each(function (ZktecoDeviceCommand $command) {
                $reason = $command->status === 'sent'
                    ? '[expired-no-ack] query command timed out'
                    : '[expired-unsent] query command timed out';

                $command->update([
                    'status' => 'failed',
                    'ack_payload' => $reason,
                    'acknowledged_at' => now(),
                ]);
            });
    }

    private function settleSupersededDeleteCommands(string $deviceSn, int $pin, string $reason): void
    {
        if ($deviceSn === '' || $pin <= 0) {
            return;
        }

        $this->settleRelatedDeleteCommands($deviceSn, $pin, $reason, ['pending', 'sent', 'failed']);
    }

    private function settleRelatedDeleteCommands(string $deviceSn, int $pin, string $payload, array $statuses = ['pending', 'sent']): void
    {
        if ($deviceSn === '' || $pin <= 0) {
            return;
        }

        ZktecoDeviceCommand::query()
            ->where('device_sn', $deviceSn)
            ->where('pin', $pin)
            ->whereIn('status', $statuses)
            ->get()
            ->filter(fn ($command) => $this->isUserDeleteCommand((string) $command->command_template))
            ->each(function (ZktecoDeviceCommand $command) use ($payload) {
                $command->update([
                    'status' => 'acked',
                    'ack_payload' => '[delete-settled] ' . $payload,
                    'acknowledged_at' => now(),
                ]);
            });
    }

    private function isUserDeleteCommand(string $template): bool
    {
        $needleSet = [
            'DATA DELETE tablename=user',
            'DATA DELETE user',
            'DELETE USER',
            'DeleteUser',
        ];

        foreach ($needleSet as $needle) {
            if (str_contains($template, $needle)) {
                return true;
            }
        }

        return false;
    }
}
