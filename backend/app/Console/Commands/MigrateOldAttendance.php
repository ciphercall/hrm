<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;
// https://chatgpt.com/s/t_6961fe584364819186c69d604fe20480 neccesary information   link for this migration

// class MigrateOldAttendance extends Command
// {
//     protected $signature = 'attendance:migrate-old
//         {--from=2024-01-01}
//         {--to=2024-12-31}
//         {--company=3}
//         {--chunk=200}
//         {--truncate=0 : 1 দিলে নতুন টেবিল থেকে ওই date range এর ডাটা আগে delete করবে}';

//     protected $description = 'Migrate old attendances (approved) into new_attendance_infos & new_attendance_details';

//     public function handle()
//     {
//         $from    = Carbon::parse($this->option('from'))->startOfDay();
//         $to      = Carbon::parse($this->option('to'))->endOfDay();
//         $company = (int) $this->option('company');
//         $chunk   = max(50, (int) $this->option('chunk'));
//         $truncate = (int)$this->option('truncate') === 1;

//         $this->info("Migrating approved attendances: {$from->toDateString()} to {$to->toDateString()} (companyId={$company}, chunk={$chunk})");

//         if ($truncate) {
//             $this->warn("TRUNCATE MODE: deleting new data for date range...");
//             DB::beginTransaction();
//             try {
//                 // delete details by date range
//                 DB::table('new_attendance_details')
//                     ->whereDate('attDate', '>=', $from->toDateString())
//                     ->whereDate('attDate', '<=', $to->toDateString())
//                     ->delete();

//                 // delete infos by date range
//                 DB::table('new_attendance_infos')
//                     ->whereDate('attDate', '>=', $from->toDateString())
//                     ->whereDate('attDate', '<=', $to->toDateString())
//                     ->delete();

//                 DB::commit();
//             } catch (\Throwable $e) {
//                 DB::rollBack();
//                 throw $e;
//             }
//         }

//         $baseQuery = DB::table('attendances')
//             ->whereRaw("LOWER(status) = 'approved'")
//             ->whereDate('date', '>=', $from->toDateString())
//             ->whereDate('date', '<=', $to->toDateString())
//             ->orderBy('id');

//         $total = (clone $baseQuery)->count();
//         $this->info("Total old rows found: {$total}");

//         $processed = 0;

//         $baseQuery->chunkById($chunk, function ($rows) use (&$processed, $company) {

//             DB::beginTransaction();
//             try {
//                 foreach ($rows as $a) {

//                     $attDate  = Carbon::parse($a->date)->toDateString();
//                     $sectorId = (int) ($a->sectorId ?? 0);
//                     $shiftId  = (int) ($a->shiftId ?? 0);

//                     // allow shiftId nullable? your new infos unique includes shiftId, so keep it
//                     if ($sectorId <= 0) continue;

//                     $companyId = (int) ($a->companyId ?? $company);

//                     // ===== 1) UPSERT new_attendance_infos by oldAttendanceId (best mapping) =====
//                     $infoId = DB::table('new_attendance_infos')
//                         ->where('oldAttendanceId', $a->id)
//                         ->value('id');

//                     if (!$infoId) {
//                         // If already exists by (sectorId, shiftId, attDate), reuse it (avoid unique conflict)
//                         $infoId = DB::table('new_attendance_infos')
//                             ->where('sectorId', $sectorId)
//                             ->where('shiftId', $shiftId ?: null)
//                             ->whereDate('attDate', $attDate)
//                             ->value('id');
//                     }

//                     if (!$infoId) {
//                         $infoId = DB::table('new_attendance_infos')->insertGetId([
//                             'oldAttendanceId'=> $a->id,
//                             'companyId'     => $companyId,
//                             'sectorId'      => $sectorId,
//                             'shiftId'       => $shiftId ?: null,
//                             'attDate'       => $attDate,

//                             'presentCount'  => (int)($a->presentCount ?? 0),
//                             'absentCount'   => (int)($a->absentCount ?? 0),
//                             'leaveCount'    => (int)($a->leaveCount ?? 0),
//                             'holidayCount'  => (int)($a->holidayCount ?? 0),

//                             'source'        => 'api',
//                             'crBy'          => $a->crBy ?? null,
//                             'appBy'         => $a->appBy ?? null,
//                             'status'        => 'approved',
//                             'approved_at'   => $a->approved_at ?? null,

//                             'created_at'    => now(),
//                             'updated_at'    => now(),
//                             'deleted_at'    => null,
//                         ]);
//                     } else {
//                         // update oldAttendanceId if missing
//                         DB::table('new_attendance_infos')->where('id', $infoId)->update([
//                             'oldAttendanceId' => DB::raw("COALESCE(oldAttendanceId, {$a->id})"),
//                             'companyId'       => $companyId,
//                             'updated_at'      => now(),
//                         ]);
//                     }

//                     // ===== 2) Build details rows from old JSON =====
//                     $raw = $a->attendance;
//                     $decoded = is_string($raw) ? json_decode($raw, true) : (array)$raw;
//                     if (!is_array($decoded) || empty($decoded)) continue;

//                     // For re-run safe: delete previous details for this batch+refId
//                     DB::table('new_attendance_details')
//                         ->where('newAttendanceId', $infoId)
//                         ->where('refTable', 'attendances')
//                         ->where('refId', $a->id)
//                         ->delete();

//                     $now = now();
//                     $items = [];

//                     foreach ($decoded as $r) {
//                         $employeeId = (int) ($r['employeeId'] ?? 0);
//                         if ($employeeId <= 0) continue;

//                         $attendanceType = strtolower((string)($r['attendanceType'] ?? ''));
//                         $leaveTypeId    = $r['leaveTypeId'] ?? null;

//                         $inTime  = $this->normalizeDateTime($attDate, $r['inTime'] ?? null);
//                         $outTime = $this->normalizeDateTime($attDate, $r['outTime'] ?? null);

//                         $items[] = [
//                             'newAttendanceId' => $infoId,
//                             'sectorId'        => $sectorId,
//                             // 'shiftId'         => $shiftId ?: null,          // ✅ requires shiftId column (Option A)
//                             'employeeId'      => $employeeId,
//                             'attDate'         => $attDate,

//                             'newLeaveTypeId'  => is_numeric($leaveTypeId) ? (int)$leaveTypeId : null,
//                             'attendanceType'  => $attendanceType ?: null,

//                             'inTime'          => $inTime,
//                             'outTime'         => $outTime,

//                             'workMinutes'      => (int)($r['workMinutes'] ?? 0),
//                             'lateMinutes'      => (int)($r['lateMinutes'] ?? 0),
//                             'earlyLeaveMinutes'=> (int)($r['earlyLeaveMinutes'] ?? 0),
//                             'overtimeMinutes'  => (int)($r['overtimeMinutes'] ?? 0),

//                             'holidayId'       => isset($r['holidayId']) && is_numeric($r['holidayId']) ? (int)$r['holidayId'] : null,

//                             'source'          => $r['source'] ?? 'api',
//                             'meditation'      => $r['meditation'] ?? null,
//                             'note'            => $r['note'] ?? null,

//                             'refTable'        => 'attendances',
//                             'refId'           => $a->id,
//                             'status'          => 'approved',

//                             'created_at'      => $now,
//                             'updated_at'      => $now,
//                             'deleted_at'      => null,
//                         ];
//                     }

//                     if (!empty($items)) {
//                         $this->insertIgnore('new_attendance_details', $items);
//                     }

//                     // ===== 3) (Optional) recompute header summary from details (accurate) =====
//                     // Since you already have presentCount/absentCount in old table, you can skip.
//                     // But if you want exact from details:
//                     $counts = DB::table('new_attendance_details')
//                         ->selectRaw("
//                             SUM(attendanceType='present') as presentCount,
//                             SUM(attendanceType='absent')  as absentCount,
//                             SUM(attendanceType='leave')   as leaveCount,
//                             SUM(attendanceType='holiday') as holidayCount
//                         ")
//                         ->where('newAttendanceId', $infoId)
//                         ->first();

//                     DB::table('new_attendance_infos')
//                         ->where('id', $infoId)
//                         ->update([
//                             'presentCount' => (int)($counts->presentCount ?? 0),
//                             'absentCount'  => (int)($counts->absentCount ?? 0),
//                             'leaveCount'   => (int)($counts->leaveCount ?? 0),
//                             'holidayCount' => (int)($counts->holidayCount ?? 0),
//                             'updated_at'   => now(),
//                         ]);
//                 }

//                 DB::commit();
//             } catch (\Throwable $e) {
//                 DB::rollBack();
//                 throw $e;
//             }

//             $processed += count($rows);
//             $this->info("Processed: {$processed}");
//         });

//         $this->info("DONE. Migrated rows processed: {$processed}");
//         return 0;
//     }

//     private function normalizeDateTime(string $date, $timeOrDateTime): ?string
//     {
//         if (!$timeOrDateTime) return null;

//         if (preg_match('/^\d{4}-\d{2}-\d{2}/', (string)$timeOrDateTime)) {
//             return Carbon::parse($timeOrDateTime)->toDateTimeString();
//         }

//         return Carbon::parse($date . ' ' . $timeOrDateTime)->toDateTimeString();
//     }

//     private function insertIgnore(string $table, array $rows): void
//     {
//         foreach (array_chunk($rows, 500) as $chunk) {
//             $columns = array_keys($chunk[0]);

//             $bindings = [];
//             $placeholders = [];

//             foreach ($chunk as $row) {
//                 $placeholders[] = '(' . implode(',', array_fill(0, count($columns), '?')) . ')';
//                 foreach ($columns as $col) {
//                     $bindings[] = $row[$col];
//                 }
//             }

//             $sql = "INSERT IGNORE INTO {$table} (`" . implode('`,`', $columns) . "`) VALUES " . implode(',', $placeholders);
//             DB::statement($sql, $bindings);
//         }
//     }
// }
