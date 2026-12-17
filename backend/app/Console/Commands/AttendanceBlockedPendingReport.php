<?php

namespace App\Console\Commands;

use App\Models\NewAttendanceRequest;
use App\Services\AttendanceDeviceRegistryService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Schema;

/**
 * Lists pending attendance requests that have been waiting on HR approval,
 * grouped by the device-registry gate that blocks them. Blocked rows produce
 * no logs and sit pending forever until the registry is fixed (device added,
 * approved, sector assigned) — this report makes that backlog visible so ops
 * can fix the registry instead of discovering blank days on reports.
 * Read-only: approving stays a human action in the workflow UI.
 */
class AttendanceBlockedPendingReport extends Command
{
    protected $signature = 'attendance:blocked-pending
                            {--days=7 : Only list requests older than this many days (attDate)}
                            {--limit=200 : Maximum rows to evaluate}
                            {--all : Also list rows whose gate currently passes (ready/not_applicable)}';

    protected $description = 'List pending attendance requests blocked by the device registry gate, grouped by gate code';

    public function handle(AttendanceDeviceRegistryService $registry): int
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            $this->error('Table new_attendance_requests not found.');

            return self::FAILURE;
        }

        $days = max(0, (int) $this->option('days'));
        $limit = max(1, (int) $this->option('limit'));
        $showAll = (bool) $this->option('all');
        $cutoff = Carbon::today()->subDays($days)->toDateString();

        $rows = NewAttendanceRequest::query()
            ->where('status', 'pending')
            ->whereDate('attDate', '<=', $cutoff)
            ->orderBy('attDate')
            ->orderBy('employeeId')
            ->limit($limit)
            ->get();

        if ($rows->isEmpty()) {
            $this->info("No pending requests on or before {$cutoff}.");

            return self::SUCCESS;
        }

        $groups = [];
        foreach ($rows as $row) {
            $state = $registry->deviceApprovalStateForAttendanceRequest($row);
            $code = (string) ($state['code'] ?? 'unknown');
            if (! $showAll && in_array($code, ['ready', 'not_applicable'], true)) {
                continue;
            }

            $groups[$code][] = [
                'employeeId' => (int) $row->employeeId,
                'attDate' => Carbon::parse($row->attDate)->toDateString(),
                'requestType' => (string) ($row->requestType ?? ''),
                'device' => trim((string) ($row->requestedInDeviceType ?? $row->deviceType)).' '
                    .(string) ($row->requestedInDeviceIdentifier ?? $row->deviceIdentifier ?? ''),
                'deviceSector' => $state['sources'][0]['deviceSector'] ?? null,
                'message' => (string) ($state['message'] ?? ''),
                'ageDays' => Carbon::parse($row->attDate)->diffInDays(Carbon::today()),
            ];
        }

        if ($groups === []) {
            $this->info("{$rows->count()} pending request(s) checked; none blocked by the device gate (all ready).");

            return self::SUCCESS;
        }

        foreach ($groups as $code => $items) {
            $this->newLine();
            $this->info(sprintf('[%s] %d request(s)', $code, count($items)));

            foreach ($items as $item) {
                $this->line(sprintf(
                    '  employeeId=%d attDate=%s type=%s device=%s age=%dd%s',
                    $item['employeeId'],
                    $item['attDate'],
                    $item['requestType'] !== '' ? $item['requestType'] : '-',
                    trim($item['device']) !== '' ? trim($item['device']) : '-',
                    $item['ageDays'],
                    $item['message'] !== '' ? ' — '.$item['message'] : ''
                ));
            }
        }

        $blocked = collect($groups)->except(['ready', 'not_applicable'])->flatten(1)->count();
        $this->newLine();
        $this->info(sprintf(
            'Checked %d pending request(s); %d blocked by the device gate. Fix the registry (add/approve device, assign sector), then approve in the workflow UI.',
            $rows->count(),
            $blocked
        ));

        return self::SUCCESS;
    }
}
