<?php

namespace App\Services\Attendance;

use App\Models\Employee;
use App\Models\Holiday;
use App\Models\Leave;
use App\Models\NewAttendanceDetail;
use App\Models\NewAttendanceRequest;
use App\Services\ZKTeco\TeamAttendanceOverlayClient;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Read-only attendance history composer for the "Attendance history" report.
 *
 * Punches, in/out times and captured locations are delegated to TeamAttendanceDetailsService so this
 * report and the existing team-attendance grid can never disagree. On top of that it adds the three
 * data groups the team grid does not carry: leave records, the manual-edit trail, and absence detail.
 *
 * Manual edits are DERIVED, not audited: there is no old/new value log for admin attendance edits in
 * this database. The trail is assembled from approved manual_attendance / punch_correction requests
 * (with their supervisor/HR approver trail) plus daily rows written directly with source = 'manual'.
 */
class AttendanceHistoryReportService
{
    public const MAX_EMPLOYEES = 500;
    public const MAX_RANGE_DAYS = 400;

    private const ABSENT_TOKENS = ['absent', 'a'];
    private const PRESENT_TOKENS = ['present', 'p'];

    public function __construct(
        private TeamAttendanceDetailsService $teamDetails,
        private TeamAttendanceOverlayClient $overlay,
        private AttendancePunchPolicyService $punchPolicy
    ) {}

    /**
     * @param  array<int, int>  $employeeIds
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    public function build(
        array $employeeIds,
        string $startDate,
        string $endDate,
        ?int $sectorId,
        array $options = [],
        ?string $bearerToken = null
    ): array {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();

        if ($start->gt($end)) {
            throw new \InvalidArgumentException('The from date must be on or before the to date.');
        }

        if ($start->diffInDays($end) > self::MAX_RANGE_DAYS) {
            throw new \InvalidArgumentException(
                'Date range cannot exceed '.self::MAX_RANGE_DAYS.' days.'
            );
        }

        $employeeIds = array_values(array_unique(array_filter(array_map('intval', $employeeIds))));

        if (count($employeeIds) === 0) {
            return [
                'meta' => $this->meta($start, $end, $sectorId, 0, $options),
                'summary' => $this->emptySummary(),
                'employees' => [],
                'leaves' => [],
                'manualEdits' => [],
                'absences' => [],
            ];
        }

        if (count($employeeIds) > self::MAX_EMPLOYEES) {
            throw new \InvalidArgumentException(
                'Too many employees (max '.self::MAX_EMPLOYEES.'). Narrow the sector or date range.'
            );
        }

        $officeStart = trim((string) ($options['office_start'] ?? '09:00')) ?: '09:00';
        $toleranceMinutes = (int) ($options['tolerance_minutes'] ?? 15);
        $absenceMode = (string) ($options['absence_mode'] ?? 'with_gaps');
        if (! in_array($absenceMode, ['explicit', 'with_gaps'], true)) {
            $absenceMode = 'with_gaps';
        }

        $startStr = $start->toDateString();
        $endStr = $end->toDateString();

        $overlayEmployees = $this->overlayEmployees(
            $employeeIds,
            $startStr,
            $endStr,
            $sectorId,
            $officeStart,
            $toleranceMinutes,
            $bearerToken
        );

        if ($overlayEmployees !== null) {
            $employees = $overlayEmployees;
        } else {
            $team = $this->teamDetails->build(
                $employeeIds,
                $startStr,
                $endStr,
                $sectorId,
                $officeStart,
                $toleranceMinutes
            );

            $employees = $team['employees'] ?? [];
        }

        // Shared punch policy before anything is derived from the rows: 2-minute
        // checkout rule, out-field clearing, sectorId + in/out device matches and
        // the summary check-in breakdown. dayStatus, absences and summary all
        // operate on these filtered rows.
        $employees = $this->punchPolicy->apply($employees);

        $names = $this->loadEmployeeIdentities($employeeIds);
        $sourceMap = $this->loadDetailSourceMap($employeeIds, $startStr, $endStr, $sectorId);
        $punchSourceFilter = $this->normalizeToken($options['punch_source'] ?? null);

        $employees = $this->attachIdentitiesAndSources($employees, $names, $sourceMap, $punchSourceFilter);

        $holidays = $this->loadHolidays($startStr, $endStr);
        $leaves = $this->loadLeaves($employeeIds, $startStr, $endStr, $sectorId, $options, $names);
        $leaveCoverage = $this->buildLeaveCoverage($leaves);

        $manualEdits = $this->loadManualEdits($employeeIds, $startStr, $endStr, $sectorId, $options, $names);
        $absences = $this->deriveAbsences($employees, $leaveCoverage, $holidays, $absenceMode);
        $employees = $this->enrichGridFields($employees, $leaveCoverage, $holidays);

        return [
            'meta' => $this->meta($start, $end, $sectorId, count($employees), $options),
            'summary' => $this->summarize($employees, $leaves, $manualEdits, $absences),
            'employees' => $employees,
            'leaves' => $leaves,
            'manualEdits' => $manualEdits,
            'absences' => $absences,
            'holidays' => $holidays,
        ];
    }

    /**
     * Fetch the same employee/day rows from the ZKTeco team-attendance BFF so
     * terminal punches that never mirrored into HRM appear in the report before
     * day status, absences and summary are derived. Best effort: null falls
     * back to the HRM-only grid.
     *
     * @param  array<int, int>  $employeeIds
     * @return array<int, array<string, mixed>>|null
     */
    private function overlayEmployees(
        array $employeeIds,
        string $startStr,
        string $endStr,
        ?int $sectorId,
        string $officeStart,
        int $toleranceMinutes,
        ?string $bearerToken
    ): ?array {
        $token = trim((string) $bearerToken);
        if ($token === '' || $employeeIds === [] || ! $this->overlay->isConfigured()) {
            return null;
        }

        $query = [
            'start_date' => $startStr,
            'end_date' => $endStr,
            'employee_ids' => array_values($employeeIds),
            'office_start' => $officeStart,
            'tolerance_minutes' => $toleranceMinutes,
            'page' => 1,
            'per_page' => count($employeeIds),
        ];
        if ($sectorId !== null) {
            $query['sector_id'] = $sectorId;
        }

        $payload = $this->overlay->fetchPayload($query, $token);
        $employees = $payload['data']['employees'] ?? null;

        if (! is_array($employees) || $employees === []) {
            return null;
        }

        return array_values($employees);
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    private function meta(Carbon $start, Carbon $end, ?int $sectorId, int $employeeCount, array $options): array
    {
        return [
            'startDate' => $start->toDateString(),
            'endDate' => $end->toDateString(),
            'daysInRange' => $start->diffInDays($end) + 1,
            'sectorId' => $sectorId,
            'employeeCount' => $employeeCount,
            'absenceMode' => $options['absence_mode'] ?? 'with_gaps',
            'officeStart' => $options['office_start'] ?? '09:00',
            'toleranceMinutes' => (int) ($options['tolerance_minutes'] ?? 15),
            'manualEditsAreDerived' => true,
            'generatedAt' => now()->toIso8601String(),
        ];
    }

    /**
     * @return array<string, int>
     */
    private function emptySummary(): array
    {
        return [
            'presentDays' => 0,
            'absentDays' => 0,
            'leaveDays' => 0,
            'lateDays' => 0,
            'manualEditCount' => 0,
            'leaveRecordCount' => 0,
            'totalWorkingMinutes' => 0,
        ];
    }

    /**
     * @param  array<int, int>  $employeeIds
     * @return array<int, array<string, mixed>>
     */
    private function loadEmployeeIdentities(array $employeeIds): array
    {
        $rows = Employee::query()
            ->whereIn('id', $employeeIds)
            ->get(['id', 'emp_id', 'first_name', 'last_name']);

        $map = [];
        foreach ($rows as $row) {
            $name = trim(($row->first_name ?? '').' '.($row->last_name ?? ''));
            $map[(int) $row->id] = [
                'empId' => $row->emp_id,
                'employeeName' => $name !== '' ? $name : ('Employee #'.$row->id),
            ];
        }

        return $map;
    }

    /**
     * Detail row source per employee/day so the report can label where a punch came from.
     *
     * @param  array<int, int>  $employeeIds
     * @return array<string, string|null>
     */
    private function loadDetailSourceMap(array $employeeIds, string $startStr, string $endStr, ?int $sectorId): array
    {
        $query = NewAttendanceDetail::query()
            ->whereIn('employeeId', $employeeIds)
            ->whereBetween('attDate', [$startStr, $endStr]);

        if ($sectorId !== null) {
            $query->where('sectorId', $sectorId);
        }

        $map = [];
        foreach ($query->get(['employeeId', 'attDate', 'source']) as $row) {
            $day = Carbon::parse($row->attDate)->format('Y-m-d');
            $map[(int) $row->employeeId.'|'.$day] = $row->source;
        }

        return $map;
    }

    /**
     * @param  array<int, array<string, mixed>>  $employees
     * @param  array<int, array<string, mixed>>  $names
     * @param  array<string, string|null>  $sourceMap
     * @return array<int, array<string, mixed>>
     */
    private function attachIdentitiesAndSources(
        array $employees,
        array $names,
        array $sourceMap,
        ?string $punchSourceFilter
    ): array {
        $out = [];

        foreach ($employees as $employee) {
            $employeeId = (int) $employee['employeeId'];
            $identity = $names[$employeeId] ?? null;

            $employee['empId'] = $identity['empId'] ?? null;
            if ($identity !== null) {
                $employee['employeeName'] = $identity['employeeName'];
            }

            $rows = [];
            foreach ($employee['dailyRows'] ?? [] as $row) {
                $key = $employeeId.'|'.$row['date'];
                $row['source'] = $sourceMap[$key] ?? null;

                if ($punchSourceFilter !== null) {
                    $hasPunch = ($row['inTime'] ?? null) !== null
                        || ($row['outTime'] ?? null) !== null
                        || (int) ($row['workMinutes'] ?? 0) > 0;

                    if (! $hasPunch) {
                        continue;
                    }

                    // Effective source: the detail row's source wins; request-only
                    // punches (no detail row) derive from their device types so
                    // filtering by punch_source cannot silently drop them.
                    $effectiveSource = $this->normalizeToken($row['source'])
                        ?? $this->sourceFromDeviceTypes($row);
                    if ($effectiveSource !== $punchSourceFilter) {
                        continue;
                    }
                }

                $rows[] = $row;
            }

            $employee['dailyRows'] = $rows;
            $out[] = $employee;
        }

        return $out;
    }

    /**
     * Additive per-day fields for the check-ins grid: the punch-truth `dayStatus`
     * letter (P/A/L/H/—) and `isLate`. Existing fields and summary counts are
     * untouched; `dayStatus` uses today's punch even on a holiday/weekend.
     *
     * `sectorId`, `inDeviceMatch` and `outDeviceMatch` are set earlier by
     * AttendancePunchPolicyService so the history report, the team grid and the
     * ZKTeco overlay share one device-sector judgement.
     *
     * @param  array<int, array<string, mixed>>  $employees
     * @param  array<int, array<string, true>>  $leaveCoverage
     * @param  array<int, array<string, mixed>>  $holidays
     * @return array<int, array<string, mixed>>
     */
    private function enrichGridFields(array $employees, array $leaveCoverage, array $holidays): array
    {
        if ($employees === []) {
            return $employees;
        }

        $todayStr = now()->toDateString();

        foreach ($employees as &$employee) {
            $employeeId = (int) $employee['employeeId'];

            $joiningDate = $employee['joiningDate'] ?? null;
            if ($joiningDate !== null) {
                try {
                    $joiningDate = Carbon::parse((string) $joiningDate)->toDateString();
                } catch (\Throwable) {
                    $joiningDate = null;
                }
            }

            foreach ($employee['dailyRows'] as &$row) {
                $row['dayStatus'] = $this->gridDayStatus($row, $employeeId, $leaveCoverage, $holidays, $joiningDate, $todayStr);

                $isHolidayRow = $this->normalizeToken($row['attendanceType'] ?? null) === 'holiday';
                $row['isLate'] = ! $isHolidayRow
                    && ((int) ($row['lateMinutes'] ?? 0) > 0 || (int) ($row['dynamicLateMinutes'] ?? 0) > 0);
            }
            unset($row);
        }
        unset($employee);

        return $employees;
    }

    /**
     * Punch-truth day letter for the grid: a real punch is Present even on a
     * holiday/weekend; otherwise approved leave coverage, then approved
     * holidays, then Absent on a working day, else not recorded (—).
     *
     * @param  array<string, true>  $leaveCoverageForEmployee
     * @param  array<int, array<string, mixed>>  $holidays
     */
    private function gridDayStatus(
        array $row,
        int $employeeId,
        array $leaveCoverage,
        array $holidays,
        ?string $joiningDate,
        string $todayStr
    ): string {
        $hasPunch = ($row['inTime'] ?? null) !== null
            || ($row['outTime'] ?? null) !== null
            || (int) ($row['workMinutes'] ?? 0) > 0;

        if ($hasPunch) {
            return 'P';
        }

        if (isset($leaveCoverage[$employeeId][$row['date']])) {
            return 'L';
        }

        $typeToken = $this->normalizeToken($row['attendanceType'] ?? null);
        if ($typeToken === 'leave') {
            return 'L';
        }

        if ($typeToken === 'holiday' || $this->holidayNameFor($holidays, $row['date']) !== null) {
            return 'H';
        }

        if ($this->isNonWorkingGapDay($row['date'], $joiningDate, $todayStr)) {
            return '—';
        }

        return 'A';
    }

    /**
     * @param  array<int, int>  $employeeIds
     * @param  array<int, array<string, mixed>>  $names
     * @param  array<string, mixed>  $options
     * @return array<int, array<string, mixed>>
     */
    private function loadLeaves(
        array $employeeIds,
        string $startStr,
        string $endStr,
        ?int $sectorId,
        array $options,
        array $names
    ): array {
        $query = Leave::query()
            ->whereIn('employeeId', $employeeIds)
            ->where(function ($q) use ($startStr, $endStr) {
                $q->whereDate('startDate', '<=', $endStr)
                    ->whereDate('endDate', '>=', $startStr);
            })
            ->with(['leaveType:id,lName,isPaid']);

        if ($sectorId !== null) {
            $query->whereHas('employee.facilities', function ($q) use ($sectorId) {
                $q->where('sectorId', $sectorId);
            });
        }

        if (! empty($options['leave_type_id'])) {
            $query->where('leaveTypeId', (int) $options['leave_type_id']);
        }

        if (! empty($options['leave_status'])) {
            $query->where('status', (string) $options['leave_status']);
        }

        $rows = $query->orderBy('startDate')->get();

        $userIds = $rows->pluck('crBy')
            ->merge($rows->pluck('appBy'))
            ->filter()
            ->unique()
            ->values()
            ->all();
        $userNames = $this->loadUserNames($userIds);

        $out = [];
        foreach ($rows as $leave) {
            $from = Carbon::parse($leave->startDate);
            $to = Carbon::parse($leave->endDate ?? $leave->startDate);
            $clippedFrom = $from->lt(Carbon::parse($startStr)) ? Carbon::parse($startStr) : $from;
            $clippedTo = $to->gt(Carbon::parse($endStr)) ? Carbon::parse($endStr) : $to;
            $days = $clippedFrom->gt($clippedTo) ? 0 : $clippedFrom->diffInDays($clippedTo) + 1;

            $employeeId = (int) $leave->employeeId;

            $out[] = [
                'id' => (int) $leave->id,
                'employeeId' => $employeeId,
                'employeeName' => $names[$employeeId]['employeeName'] ?? ('Employee #'.$employeeId),
                'empId' => $names[$employeeId]['empId'] ?? null,
                'leaveTypeId' => $leave->leaveTypeId,
                'leaveTypeName' => $leave->leaveType->lName ?? null,
                'isPaid' => $leave->leaveType->isPaid ?? null,
                'startDate' => $from->toDateString(),
                'endDate' => $to->toDateString(),
                'daysInRange' => $days,
                'status' => $leave->status,
                'reason' => $leave->reason,
                'note' => $leave->note,
                'appliedBy' => $userNames[(int) $leave->crBy] ?? null,
                'approvedBy' => $userNames[(int) $leave->appBy] ?? null,
                'createdAt' => optional($leave->created_at)->toIso8601String(),
            ];
        }

        return $out;
    }

    /**
     * Manual-edit trail: request-based edits plus daily rows written directly as source = 'manual'.
     *
     * @param  array<int, int>  $employeeIds
     * @param  array<int, array<string, mixed>>  $names
     * @param  array<string, mixed>  $options
     * @return array<int, array<string, mixed>>
     */
    private function loadManualEdits(
        array $employeeIds,
        string $startStr,
        string $endStr,
        ?int $sectorId,
        array $options,
        array $names
    ): array {
        $editKind = (string) ($options['edit_kind'] ?? 'all');
        $out = [];

        if ($editKind === 'all' || $editKind === 'request') {
            $requestCols = [
                'id', 'employeeId', 'attDate', 'requestType',
                'requestedInTime', 'requestedOutTime',
                'requestedInDeviceType', 'requestedInDeviceIdentifier',
                'requestedOutDeviceType', 'requestedOutDeviceIdentifier',
                'reason', 'status', 'supervisorStatus', 'supervisorApprovedBy',
                'supervisorActionAt', 'hrStatus', 'hrApprovedBy', 'hrActionAt',
                'crBy', 'updated_at', 'lat', 'lng', 'address',
            ];
            // Directional GPS columns are optional on older dumps; selecting a missing
            // column would fail the whole report.
            foreach ([
                'requestedInLat', 'requestedInLng', 'requestedInAddress',
                'requestedOutLat', 'requestedOutLng', 'requestedOutAddress',
            ] as $optionalColumn) {
                if (Schema::hasColumn('new_attendance_requests', $optionalColumn)) {
                    $requestCols[] = $optionalColumn;
                }
            }

            $query = NewAttendanceRequest::query()
                ->whereIn('employeeId', $employeeIds)
                ->whereDate('attDate', '>=', $startStr)
                ->whereDate('attDate', '<=', $endStr)
                ->whereIn('requestType', ['manual_attendance', 'punch_correction']);

            if ($sectorId !== null) {
                $query->where('sectorId', $sectorId);
            }

            if (! empty($options['edit_status'])) {
                $query->where('status', (string) $options['edit_status']);
            }

            $requests = $query->orderBy('attDate')->get($requestCols);

            $approverIds = $requests->pluck('supervisorApprovedBy')
                ->merge($requests->pluck('hrApprovedBy'))
                ->merge($requests->pluck('crBy'))
                ->filter()
                ->unique()
                ->values()
                ->all();
            $approverNames = $this->loadUserNames($approverIds);

            foreach ($requests as $request) {
                $employeeId = (int) $request->employeeId;

                $out[] = [
                    'kind' => 'request',
                    'id' => (int) $request->id,
                    'employeeId' => $employeeId,
                    'employeeName' => $names[$employeeId]['employeeName'] ?? ('Employee #'.$employeeId),
                    'empId' => $names[$employeeId]['empId'] ?? null,
                    'date' => Carbon::parse($request->attDate)->format('Y-m-d'),
                    'requestType' => $request->requestType,
                    'requestedInTime' => optional($request->requestedInTime)->toIso8601String(),
                    'requestedOutTime' => optional($request->requestedOutTime)->toIso8601String(),
                    'requestedInDeviceType' => $request->requestedInDeviceType,
                    'requestedInDeviceIdentifier' => $request->requestedInDeviceIdentifier,
                    'requestedOutDeviceType' => $request->requestedOutDeviceType,
                    'requestedOutDeviceIdentifier' => $request->requestedOutDeviceIdentifier,
                    'lat' => $request->lat,
                    'lng' => $request->lng,
                    'address' => $request->address,
                    'inLat' => $request->requestedInLat,
                    'inLng' => $request->requestedInLng,
                    'inAddress' => $request->requestedInAddress,
                    'outLat' => $request->requestedOutLat,
                    'outLng' => $request->requestedOutLng,
                    'outAddress' => $request->requestedOutAddress,
                    'reason' => $request->reason,
                    'status' => $request->status,
                    'supervisorStatus' => $request->supervisorStatus,
                    'supervisorApprovedBy' => $approverNames[(int) $request->supervisorApprovedBy] ?? null,
                    'supervisorActionAt' => optional($request->supervisorActionAt)->toIso8601String(),
                    'hrStatus' => $request->hrStatus,
                    'hrApprovedBy' => $approverNames[(int) $request->hrApprovedBy] ?? null,
                    'hrActionAt' => optional($request->hrActionAt)->toIso8601String(),
                    'submittedBy' => $approverNames[(int) $request->crBy] ?? null,
                    'updatedAt' => optional($request->updated_at)->toIso8601String(),
                ];
            }
        }

        if ($editKind === 'all' || $editKind === 'direct') {
            $query = NewAttendanceDetail::query()
                ->whereIn('employeeId', $employeeIds)
                ->whereBetween('attDate', [$startStr, $endStr])
                ->whereRaw('LOWER(source) = ?', ['manual']);

            if ($sectorId !== null) {
                $query->where('sectorId', $sectorId);
            }

            foreach ($query->orderBy('attDate')->get() as $detail) {
                $employeeId = (int) $detail->employeeId;

                $out[] = [
                    'kind' => 'direct_manual',
                    'id' => (int) $detail->id,
                    'employeeId' => $employeeId,
                    'employeeName' => $names[$employeeId]['employeeName'] ?? ('Employee #'.$employeeId),
                    'empId' => $names[$employeeId]['empId'] ?? null,
                    'date' => Carbon::parse($detail->attDate)->format('Y-m-d'),
                    'requestType' => 'direct_manual',
                    'attendanceType' => $detail->attendanceType,
                    'requestedInTime' => optional($detail->inTime)->toIso8601String(),
                    'requestedOutTime' => optional($detail->outTime)->toIso8601String(),
                    'status' => 'applied',
                    'source' => $detail->source,
                    'updatedAt' => optional($detail->updated_at)->toIso8601String(),
                ];
            }
        }

        usort($out, function ($a, $b) {
            return [$a['date'], $a['employeeId']] <=> [$b['date'], $b['employeeId']];
        });

        return $out;
    }

    /**
     * @param  array<int, array<string, mixed>>  $leaves
     * @return array<int, array<string, true>>
     */
    private function buildLeaveCoverage(array $leaves): array
    {
        $coverage = [];

        foreach ($leaves as $leave) {
            $status = strtolower((string) ($leave['status'] ?? ''));
            if ($status !== '' && ! in_array($status, ['approved', 'approved_by_hr', 'pending'], true)) {
                continue;
            }

            $period = CarbonPeriod::create($leave['startDate'], $leave['endDate']);
            foreach ($period as $date) {
                $coverage[(int) $leave['employeeId']][$date->format('Y-m-d')] = true;
            }
        }

        return $coverage;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function loadHolidays(string $startStr, string $endStr): array
    {
        $rows = Holiday::query()
            ->where(function ($q) use ($startStr, $endStr) {
                $q->whereDate('startDate', '<=', $endStr)
                    ->whereDate('endDate', '>=', $startStr);
            })
            ->orderBy('startDate')
            ->get(['id', 'holidayName', 'startDate', 'endDate', 'status']);

        $out = [];
        foreach ($rows as $row) {
            if (strtolower((string) $row->status) !== 'approved') {
                continue;
            }

            $out[] = [
                'id' => (int) $row->id,
                'holidayName' => $row->holidayName,
                'startDate' => Carbon::parse($row->startDate)->toDateString(),
                'endDate' => Carbon::parse($row->endDate ?? $row->startDate)->toDateString(),
            ];
        }

        return $out;
    }

    /**
     * Absence detail from the merged daily rows: explicit absent days plus (optionally) gap days with
     * no punch, no leave and no holiday. Gap-derived (no_record) absences skip ISO Fri/Sat weekends,
     * future days and days before the employee joined; explicit absences are never skipped.
     *
     * @param  array<int, array<string, mixed>>  $employees
     * @param  array<int, array<string, true>>  $leaveCoverage
     * @param  array<int, array<string, mixed>>  $holidays
     * @return array<int, array<string, mixed>>
     */
    private function deriveAbsences(
        array $employees,
        array $leaveCoverage,
        array $holidays,
        string $absenceMode
    ): array {
        $out = [];

        $today = now()->toDateString();

        foreach ($employees as $employee) {
            $employeeId = (int) $employee['employeeId'];
            // Joining date rides on the team payload (EmployeeFacility jDate/fDate meta);
            // when null the before-joining skip simply does not apply.
            $joiningDate = $employee['joiningDate'] ?? null;
            if ($joiningDate !== null) {
                // A malformed jDate in legacy data must not 500 the whole report.
                try {
                    $joiningDate = Carbon::parse((string) $joiningDate)->toDateString();
                } catch (\Throwable) {
                    $joiningDate = null;
                }
            }

            foreach ($employee['dailyRows'] ?? [] as $row) {
                $typeToken = $this->normalizeToken($row['attendanceType'] ?? null);
                $hasPunch = ($row['inTime'] ?? null) !== null
                    || ($row['outTime'] ?? null) !== null
                    || (int) ($row['workMinutes'] ?? 0) > 0;

                $isExplicitAbsent = in_array($typeToken, self::ABSENT_TOKENS, true)
                    || (in_array($typeToken, self::PRESENT_TOKENS, true) && ! $hasPunch);

                $holidayName = $this->holidayNameFor($holidays, $row['date']);
                $hasLeave = isset($leaveCoverage[$employeeId][$row['date']]);

                if ($isExplicitAbsent) {
                    $out[] = [
                        'employeeId' => $employeeId,
                        'employeeName' => $employee['employeeName'] ?? ('Employee #'.$employeeId),
                        'empId' => $employee['empId'] ?? null,
                        'date' => $row['date'],
                        'kind' => 'explicit_absent',
                        'attendanceType' => $row['attendanceType'],
                        'hasPunch' => $hasPunch,
                        'hasLeave' => $hasLeave,
                        'holidayName' => $holidayName,
                    ];
                    continue;
                }

                if ($absenceMode !== 'with_gaps') {
                    continue;
                }

                if (! $hasPunch && $typeToken === null && ! $hasLeave && $holidayName === null
                    && ! $this->isNonWorkingGapDay($row['date'], $joiningDate, $today)) {
                    $out[] = [
                        'employeeId' => $employeeId,
                        'employeeName' => $employee['employeeName'] ?? ('Employee #'.$employeeId),
                        'empId' => $employee['empId'] ?? null,
                        'date' => $row['date'],
                        'kind' => 'no_record',
                        'attendanceType' => null,
                        'hasPunch' => false,
                        'hasLeave' => false,
                        'holidayName' => null,
                    ];
                }
            }
        }

        return $out;
    }

    /**
     * Gap-derived absences only: ISO Fri/Sat weekend, a day after today, or a day before
     * the employee joined (no skip when the joining date is unknown).
     */
    private function isNonWorkingGapDay(string $date, ?string $joiningDate, string $today): bool
    {
        if ($this->isWeekendIso($date)) {
            return true;
        }

        if ($date > $today) {
            return true;
        }

        return $joiningDate !== null && $date < $joiningDate;
    }

    /**
     * House weekend rule: ISO days 5 (Fri) and 6 (Sat).
     */
    private function isWeekendIso(string $date): bool
    {
        try {
            return in_array(Carbon::parse($date)->dayOfWeekIso, [5, 6], true);
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $holidays
     */
    private function holidayNameFor(array $holidays, string $date): ?string
    {
        foreach ($holidays as $holiday) {
            if ($date >= $holiday['startDate'] && $date <= $holiday['endDate']) {
                return $holiday['holidayName'];
            }
        }

        return null;
    }

    /**
     * @param  array<int, array<string, mixed>>  $employees
     * @param  array<int, array<string, mixed>>  $leaves
     * @param  array<int, array<string, mixed>>  $manualEdits
     * @param  array<int, array<string, mixed>>  $absences
     * @return array<string, int>
     */
    private function summarize(array $employees, array $leaves, array $manualEdits, array $absences): array
    {
        $summary = $this->emptySummary();

        foreach ($employees as $employee) {
            $summary['presentDays'] += (int) ($employee['summary']['presentCount'] ?? 0);
            $summary['leaveDays'] += (int) ($employee['summary']['leaveCount'] ?? 0);
            $summary['lateDays'] += (int) ($employee['summary']['lateCount'] ?? 0);
            $summary['totalWorkingMinutes'] += (int) ($employee['summary']['totalWorkingMinutes'] ?? 0);
        }

        $summary['absentDays'] = count($absences);
        $summary['manualEditCount'] = count($manualEdits);
        $summary['leaveRecordCount'] = count($leaves);

        return $summary;
    }

    /**
     * @param  array<int, int|string|null>  $ids
     * @return array<int, string>
     */
    private function loadUserNames(array $ids): array
    {
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));

        if (count($ids) === 0) {
            return [];
        }

        return DB::table('users')->whereIn('id', $ids)->pluck('name', 'id')->all();
    }

    private function normalizeToken(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $token = strtolower(trim((string) $value));

        return $token === '' ? null : $token;
    }

    /**
     * Punch-source token derived from directional device types, used only when
     * the day has no detail-row source. Mirrors the publish mapping (zkteco ->
     * biometric logs, everything else -> self).
     *
     * @param  array<string, mixed>  $row
     */
    private function sourceFromDeviceTypes(array $row): ?string
    {
        foreach (['inDeviceType', 'outDeviceType'] as $key) {
            $type = $this->normalizeToken($row[$key] ?? null);
            if ($type === 'zkteco' || $type === 'hikvision') {
                return 'biometric';
            }
            if ($type === 'android') {
                return 'self';
            }
        }

        return null;
    }
}
