<?php

namespace App\Services\Leave;

use Illuminate\Support\Facades\DB;

class FacilityLeaveSyncService
{
    /**
     * MAIN SYNC
     * employee_facilities.tLeave = (totalEarnedLeave - totalLeaveTableinfo.paidQty)
     * only mismatched values updated
     */
    public function syncFromAttendanceSummary(string $startDate, string $endDate, array $opt = []): array
    {
        $attendanceSvc = app(\App\Services\AttendanceService::class);

        $page  = 1;
        $limit = (int)($opt['limit'] ?? 200);
        $limit = $limit > 0 ? min($limit, 200) : 200;

        $totalScanned = 0;

        $tmp = 'tmp_leave_sync_' . uniqid();

        DB::statement("
            CREATE TEMPORARY TABLE {$tmp} (
                employeeId BIGINT NOT NULL,
                sectorId BIGINT NOT NULL,
                departmentId BIGINT NOT NULL,
                designationId BIGINT NOT NULL,
                tLeaveInt INT NOT NULL,
                PRIMARY KEY (employeeId, sectorId, departmentId, designationId)
            ) ENGINE=MEMORY
        ");

        try {
            while (true) {
                $result = $attendanceSvc->getTotalAttendanceSummary(
                    $startDate,
                    $endDate,
                    array_merge($opt, [
                        'page' => $page,
                        'limit' => $limit,
                        'include_records' => false,
                    ])
                );

                $data = $result['data'] ?? [];
                if (empty($data) || !is_array($data)) break;

                $rows = [];

                foreach ($data as $eid => $row) {
                    $totalScanned++;

                    $employeeId    = (int)($row['employeeDbId'] ?? $eid);
                    $sectorId      = (int)($row['runningSectorId'] ?? 0);
                    $departmentId  = (int)($row['runningDepartmentId'] ?? 0);
                    $designationId = (int)($row['runningDesignationId'] ?? 0);

                    if ($employeeId <= 0 || $sectorId <= 0 || $departmentId <= 0 || $designationId <= 0) {
                        continue;
                    }

                    $earned = (float)($row['totalEarnedLeave'] ?? 0);

                    $paidQty = 0;
                    if (isset($row['totalLeaveTableinfo']) && is_array($row['totalLeaveTableinfo'])) {
                        $paidQty = (float)($row['totalLeaveTableinfo']['paidQty'] ?? 0);
                    }

                    $available = $earned - $paidQty;

                    $availableInt = (int) round((float)$available);

                    //  tinyint safe clamp
                    if ($availableInt < 0) $availableInt = 0;
                    if ($availableInt > 127) $availableInt = 127;

                    $rows[] = [$employeeId, $sectorId, $departmentId, $designationId, $availableInt];
                }

                if (!empty($rows)) {
                    $this->upsertTemp($tmp, $rows);
                }

                $returned = (int)($result['meta']['returned'] ?? count($data));
                if ($returned < $limit) break;

                $page++;
            }

            $stagedRow = DB::selectOne("SELECT COUNT(*) AS cnt FROM {$tmp}");
            $staged = (int)($stagedRow->cnt ?? 0);

            $joinCntRow = DB::selectOne("
                SELECT COUNT(*) AS cnt
                FROM employee_facilities ef
                INNER JOIN {$tmp} t
                    ON ef.employeeId=t.employeeId
                   AND ef.sectorId=t.sectorId
                   AND ef.departmentId=t.departmentId
                   AND ef.designationId=t.designationId
                WHERE LOWER(COALESCE(ef.status,''))='approved'
                  AND ef.deleted_at IS NULL
            ");
            $joinMatchCnt = (int)($joinCntRow->cnt ?? 0);

            //  UPDATE only when different
            $updated = DB::affectingStatement("
                UPDATE employee_facilities ef
                INNER JOIN {$tmp} t
                    ON ef.employeeId=t.employeeId
                   AND ef.sectorId=t.sectorId
                   AND ef.departmentId=t.departmentId
                   AND ef.designationId=t.designationId
                SET ef.tLeave = t.tLeaveInt,
                    ef.updated_at = NOW()
                WHERE LOWER(COALESCE(ef.status,''))='approved'
                  AND ef.deleted_at IS NULL
                  AND (
                        ef.tLeave IS NULL
                        OR CAST(ef.tLeave AS SIGNED) <> t.tLeaveInt
                  )
            ");

            return [
                'scanned' => $totalScanned,
                'staged' => $staged,
                'join_match_cnt' => $joinMatchCnt,
                'updated' => (int)$updated,
            ];

        } finally {
            DB::statement("DROP TEMPORARY TABLE IF EXISTS {$tmp}");
        }
    }

    /**
     * DEBUG ONLY (no update)
     * Shows the same calculation result + facility value + should_update
     */
    public function debugOne(string $startDate, string $endDate, array $opt, array $key): array
    {
        $attendanceSvc = app(\App\Services\AttendanceService::class);

        $employeeId = (int)($key['employeeId'] ?? 0);
        $sectorId   = (int)($key['sectorId'] ?? 0);
        $deptId     = (int)($key['departmentId'] ?? 0);
        $desigId    = (int)($key['designationId'] ?? 0);

        if ($employeeId <= 0 || $sectorId <= 0 || $deptId <= 0 || $desigId <= 0) {
            return [
                'error' => 'Invalid debug key',
                'debug_key' => $key,
            ];
        }

        $opt2 = [
            'page' => 1,
            'limit' => 200,
            'include_records' => false,

            'weekend_days' => $opt['weekend_days'] ?? '5,6',
            'count_unpaid_in_spent' => (bool)($opt['count_unpaid_in_spent'] ?? false),
            'attendance_scope' => $opt['attendance_scope'] ?? 'all',
            'facility_type' => $opt['facility_type'] ?? null,

            'sector_id' => $sectorId,
            'search' => $opt['search'] ?? (string)$employeeId,
        ];

        $attRes  = $attendanceSvc->getTotalAttendanceSummary($startDate, $endDate, $opt2);
        $attData = $attRes['data'] ?? [];

        $attRow = $attData[(string)$employeeId] ?? null;
        if (!$attRow && is_array($attData) && count($attData) === 1) {
            $attRow = reset($attData) ?: null;
        }

        //  New rule: totalEarnedLeave - paidQty
        $earned = is_array($attRow) ? (float)($attRow['totalEarnedLeave'] ?? 0) : 0;

        $paidQty = 0;
        if (is_array($attRow) && isset($attRow['totalLeaveTableinfo']) && is_array($attRow['totalLeaveTableinfo'])) {
            $paidQty = (float)($attRow['totalLeaveTableinfo']['paidQty'] ?? 0);
        }

        $calc = $earned - $paidQty;
        $calcInt = (int) round($calc);
        if ($calcInt < 0) $calcInt = 0;
        if ($calcInt > 127) $calcInt = 127;

        $dbRow = DB::selectOne("
            SELECT id, employeeId, sectorId, departmentId, designationId, tLeave, status, deleted_at
            FROM employee_facilities
            WHERE employeeId=? AND sectorId=? AND departmentId=? AND designationId=?
            LIMIT 1
        ", [$employeeId, $sectorId, $deptId, $desigId]);

        $dbTLeaveInt = null;
        if ($dbRow) {
            $castRow = DB::selectOne("SELECT CAST(? AS SIGNED) AS v", [$dbRow->tLeave]);
            $dbTLeaveInt = isset($castRow->v) ? (int)$castRow->v : null;
        }

        $reason = 'unknown';
        if (!$dbRow) $reason = 'facility_missing';
        else if (!is_null($dbRow->deleted_at)) $reason = 'soft_deleted';
        else if (strtolower(trim((string)$dbRow->status)) !== 'approved') $reason = 'status_not_approved';
        else if ($dbTLeaveInt === $calcInt) $reason = 'same_value';
        else $reason = 'mismatch_should_update';

        return [
            'debug_key' => [
                'employeeId' => $employeeId,
                'sectorId' => $sectorId,
                'departmentId' => $deptId,
                'designationId' => $desigId,
            ],
            'attendance_request_opt' => $opt2,
            'attendance_meta' => $attRes['meta'] ?? null,
            'attendance_row' => $attRow,

            'calc_rule' => 'tLeave = totalEarnedLeave - totalLeaveTableinfo.paidQty',
            'earned' => $earned,
            'paidQty' => $paidQty,
            'calc' => $calc,
            'calcInt' => $calcInt,

            'facility_row' => $dbRow,
            'facility_tLeaveInt' => $dbTLeaveInt,

            'should_update' => ($dbRow && $reason === 'mismatch_should_update'),
            'reason' => $reason,
        ];
    }

    private function upsertTemp(string $tmpTable, array $rows): void
    {
        $placeholders = [];
        $bindings = [];

        foreach ($rows as $r) {
            $placeholders[] = "(?, ?, ?, ?, ?)";
            array_push($bindings, $r[0], $r[1], $r[2], $r[3], $r[4]);
        }

        $sql = "
            INSERT INTO {$tmpTable}
            (employeeId, sectorId, departmentId, designationId, tLeaveInt)
            VALUES " . implode(',', $placeholders) . "
            ON DUPLICATE KEY UPDATE
                tLeaveInt = VALUES(tLeaveInt)
        ";

        DB::statement($sql, $bindings);
    }
}