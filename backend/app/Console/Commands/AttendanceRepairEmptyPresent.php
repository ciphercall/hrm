<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class AttendanceRepairEmptyPresent extends Command
{
    protected $signature = 'attendance:repair-empty-present
                            {--pretend : List rows that would be updated without writing}
                            {--force : Apply updates (required unless --pretend)}';

    protected $description = 'Set Present details with no in/out punches to Absent (leave Holiday/Leave alone)';

    public function handle(): int
    {
        $pretend = (bool) $this->option('pretend');
        $force = (bool) $this->option('force');

        if (! $pretend && ! $force) {
            $this->error('Pass --pretend or --force.');

            return self::FAILURE;
        }

        if (! Schema::hasTable('new_attendance_details')) {
            $this->error('Table new_attendance_details not found.');

            return self::FAILURE;
        }

        $base = DB::table('new_attendance_details')
            ->whereNull('deleted_at')
            ->whereNull('inTime')
            ->whereNull('outTime')
            ->where(function ($q) {
                $q->whereNull('workMinutes')->orWhere('workMinutes', '<=', 0);
            })
            ->whereRaw('LOWER(TRIM(attendanceType)) IN (?, ?)', ['present', 'p']);

        $candidateIds = (clone $base)->orderBy('id')->pluck('id');
        if ($candidateIds->isEmpty()) {
            $this->info('No empty Present rows found.');

            return self::SUCCESS;
        }

        $skipWithLogs = 0;
        $skipWithRequests = 0;
        $toUpdate = [];

        foreach ($candidateIds->chunk(500) as $chunk) {
            $rows = DB::table('new_attendance_details')
                ->whereIn('id', $chunk->all())
                ->get(['id', 'employeeId', 'attDate', 'attendanceType']);

            foreach ($rows as $row) {
                $day = \Carbon\Carbon::parse($row->attDate)->toDateString();
                $hasLog = false;
                if (Schema::hasTable('new_attendance_logs')) {
                    $hasLog = DB::table('new_attendance_logs')
                        ->where('employeeId', (int) $row->employeeId)
                        ->whereDate('logTime', $day)
                        ->exists();
                }

                if ($hasLog) {
                    $skipWithLogs++;

                    continue;
                }

                // A pending mobile/terminal punch lives in new_attendance_requests
                // and only becomes a log row after HR approval — so without this
                // check the command would erase a punch that nobody has reviewed
                // yet, turning an on-time check-in into an absence.
                if ($this->hasAttendanceRequest((int) $row->employeeId, $day)) {
                    $skipWithRequests++;

                    continue;
                }

                $toUpdate[] = (int) $row->id;
                if ($pretend) {
                    $this->line(sprintf(
                        'Would set id=%d employeeId=%d attDate=%s type=%s -> absent',
                        $row->id,
                        $row->employeeId,
                        $day,
                        $row->attendanceType
                    ));
                }
            }
        }

        $count = count($toUpdate);
        $this->info(sprintf(
            'Empty Present candidates=%d update=%d skipped_with_logs=%d skipped_with_requests=%d pretend=%s',
            $candidateIds->count(),
            $count,
            $skipWithLogs,
            $skipWithRequests,
            $pretend ? 'yes' : 'no'
        ));

        if ($pretend || $count === 0) {
            return self::SUCCESS;
        }

        foreach (array_chunk($toUpdate, 500) as $ids) {
            DB::table('new_attendance_details')
                ->whereIn('id', $ids)
                ->update([
                    'attendanceType' => 'absent',
                    'updated_at' => now(),
                ]);
        }

        Log::info('attendance:repair-empty-present applied', [
            'updated' => $count,
            'skipped_with_logs' => $skipWithLogs,
            'skipped_with_requests' => $skipWithRequests,
        ]);
        $this->info("Updated {$count} rows to absent.");

        return self::SUCCESS;
    }

    /**
     * True when a punch request (pending, or already decided) exists for the
     * employee/day, so the detail row is not actually empty of evidence.
     */
    private function hasAttendanceRequest(int $employeeId, string $day): bool
    {
        if (! Schema::hasTable('new_attendance_requests')) {
            return false;
        }

        return DB::table('new_attendance_requests')
            ->where('employeeId', $employeeId)
            ->whereDate('attDate', $day)
            ->whereNull('deleted_at')
            ->exists();
    }
}
