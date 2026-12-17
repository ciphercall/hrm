<?php

namespace App\Services\Attendance;

use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\NewAttendanceDetail;
use App\Traits\SectorFilter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class TeamAttendanceBulkReadService
{
    use SectorFilter;

    /**
     * @param  array<int>  $employeeIds
     * @return array<string, array<string, array<string, mixed>>>
     */
    public function attendanceDetailsBulk(
        array $employeeIds,
        string $startDate,
        string $endDate,
        ?int $sectorId
    ): array {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();
        $map = $this->bulkDetailsMap($employeeIds, $start, $end, $sectorId);
        $out = [];

        foreach ($map as $eid => $days) {
            foreach ($days as $day => $detail) {
                $out[(string) $eid][(string) $day] = [
                    'attDate' => $day,
                    'inTime' => $detail->inTime ? Carbon::parse($detail->inTime)->format('Y-m-d H:i:s') : null,
                    'outTime' => $detail->outTime ? Carbon::parse($detail->outTime)->format('Y-m-d H:i:s') : null,
                    'workMinutes' => (int) ($detail->workMinutes ?? 0),
                    'lateMinutes' => (int) ($detail->lateMinutes ?? 0),
                    'attendanceType' => $detail->attendanceType,
                    'source' => 'detail',
                ];
            }
        }

        // The HR sheet is day-level, but the punches that justify the day arrive
        // through new_attendance_requests and only become log rows after HR
        // approval. Without this overlay a pending mobile punch renders as an
        // empty row — which is exactly the "check-in not showing up" symptom.
        foreach ($this->attendanceRequestsBulk($employeeIds, $startDate, $endDate, $sectorId) as $eid => $days) {
            foreach ($days as $day => $request) {
                $existing = $out[$eid][$day] ?? null;

                if ($existing === null) {
                    $out[$eid][$day] = [
                        'attDate' => $day,
                        'inTime' => $request['inTime'],
                        'outTime' => $request['outTime'],
                        'workMinutes' => $this->minutesBetween($request['inTime'], $request['outTime']),
                        'lateMinutes' => 0,
                        'attendanceType' => ($request['inTime'] || $request['outTime']) ? 'present' : null,
                        'source' => 'mobile',
                    ];
                } elseif (($existing['inTime'] === null || $existing['outTime'] === null)
                    && ($request['inTime'] !== null || $request['outTime'] !== null)) {
                    // The sheet already has a punch for one side; only fill what
                    // is missing, so an approved sheet value is never rewritten
                    // by a later, weaker source.
                    $existing['inTime'] = $existing['inTime'] ?? $request['inTime'];
                    $existing['outTime'] = $existing['outTime'] ?? $request['outTime'];
                    $existing['workMinutes'] = $this->minutesBetween($existing['inTime'], $existing['outTime']);
                    if (empty($existing['attendanceType'])) {
                        $existing['attendanceType'] = 'present';
                    }
                    $existing['source'] = 'detail+mobile';
                    $out[$eid][$day] = $existing;
                } else {
                    // Keep the sheet row, but enrich it with the punch provenance
                    // the sheet does not carry.
                    $existing['deviceType'] = $request['deviceType'] ?? null;
                    $existing['deviceIdentifier'] = $request['deviceIdentifier'] ?? null;
                    $out[$eid][$day] = $existing;
                }
            }
        }

        return $out;
    }

    /**
     * Normalized punch view of new_attendance_requests, keyed by employee/day.
     *
     * This is the only shape other services and the ZKTeco BFF should read
     * mobile punches from, so the formatting lives here once.
     *
     * @param  array<int>  $employeeIds
     * @return array<string, array<string, array<string, mixed>>>
     */
    public function attendanceRequestsBulk(
        array $employeeIds,
        string $startDate,
        string $endDate,
        ?int $sectorId = null
    ): array {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();
        $map = $this->bulkRequestsMap($employeeIds, $start, $end, $sectorId);
        $out = [];

        foreach ($map as $eid => $days) {
            foreach ($days as $day => $row) {
                $out[(string) $eid][(string) $day] = [
                    'attDate' => $day,
                    'inTime' => $row->requestedInTime ? Carbon::parse($row->requestedInTime)->format('Y-m-d H:i:s') : null,
                    'outTime' => $row->requestedOutTime ? Carbon::parse($row->requestedOutTime)->format('Y-m-d H:i:s') : null,
                    'inDeviceType' => $row->requestedInDeviceType,
                    'inDeviceIdentifier' => $row->requestedInDeviceIdentifier,
                    'outDeviceType' => $row->requestedOutDeviceType,
                    'outDeviceIdentifier' => $row->requestedOutDeviceIdentifier,
                    'inBiometricMethod' => $row->requestedInBiometricMethod,
                    'outBiometricMethod' => $row->requestedOutBiometricMethod,
                    'deviceType' => $row->requestedInDeviceType ?: $row->requestedOutDeviceType,
                    'deviceIdentifier' => $row->requestedInDeviceIdentifier ?: $row->requestedOutDeviceIdentifier,
                    'status' => $row->status,
                    'requestType' => $row->requestType,
                    'lat' => $row->lat,
                    'lng' => $row->lng,
                    'address' => $row->address,
                    // Per-direction fixes. `lat/lng/address` above stay as the
                    // check-in location for callers that predate these columns.
                    'inLat' => $row->requestedInLat ?? null,
                    'inLng' => $row->requestedInLng ?? null,
                    'inAddress' => $row->requestedInAddress ?? null,
                    'outLat' => $row->requestedOutLat ?? null,
                    'outLng' => $row->requestedOutLng ?? null,
                    'outAddress' => $row->requestedOutAddress ?? null,
                ];
            }
        }

        return $out;
    }

    /**
     * Whole minutes between two `Y-m-d H:i:s` strings, or 0 when either is absent
     * or not in order.
     */
    private function minutesBetween(?string $inTime, ?string $outTime): int
    {
        if ($inTime === null || $outTime === null) {
            return 0;
        }

        $in = Carbon::parse($inTime);
        $out = Carbon::parse($outTime);

        return $out->greaterThan($in) ? (int) $in->diffInMinutes($out) : 0;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<string, array<string, array{first: string|null, last: string|null}>>
     */
    public function attendanceLogsBulk(
        array $employeeIds,
        string $startDate,
        string $endDate
    ): array {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();
        $map = $this->bulkLogsMap($employeeIds, $start, $end);
        $out = [];

        foreach ($map as $eid => $days) {
            foreach ($days as $day => $logs) {
                $out[(string) $eid][(string) $day] = [
                    'first' => $logs['first'] ? $logs['first']->format('Y-m-d H:i:s') : null,
                    'last' => $logs['last'] ? $logs['last']->format('Y-m-d H:i:s') : null,
                ];
            }
        }

        return $out;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<string, array{employeeName: string, designationName: string|null, joiningDate: string|null}>
     */
    public function employeeAttendanceMeta(array $employeeIds, ?int $sectorId): array
    {
        $names = $this->loadEmployeeNames($employeeIds);
        $facilityMeta = $this->loadEmployeeFacilityMeta($employeeIds, $sectorId);
        $out = [];

        foreach ($employeeIds as $eid) {
            $eid = (int) $eid;
            $meta = $facilityMeta[$eid] ?? ['designationName' => null, 'joiningDate' => null];
            $out[(string) $eid] = [
                'employeeName' => $names[$eid] ?? ('Employee #'.$eid),
                'designationName' => $meta['designationName'],
                'joiningDate' => $meta['joiningDate'],
            ];
        }

        return $out;
    }

    /**
     * @return array{employeeIds: array<int>, total: int}
     */
    public function accessibleEmployeeIds(Request $request): array
    {
        if (auth()->user() === null) {
            throw new \Illuminate\Auth\AuthenticationException('Unauthenticated.');
        }

        $sectorId = $request->filled('sector_id') ? (int) $request->input('sector_id') : null;
        $filterIds = $this->parseEmployeeIdsFilter($request);
        $requireDeviceRegistered = $request->boolean('device_registered') || $request->input('device_registered') === '1';

        $accessibleIds = $this->resolveAccessibleEmployeeIds($sectorId, $filterIds, $requireDeviceRegistered);

        return [
            'employeeIds' => $accessibleIds,
            'total' => count($accessibleIds),
        ];
    }

    /**
     * @param  array<int>  $requestedIds
     * @return array<int>
     */
    public function filterToAccessibleEmployeeIds(array $requestedIds, ?int $sectorId, bool $requireDeviceRegistered = false): array
    {
        if (auth()->user() === null) {
            throw new \Illuminate\Auth\AuthenticationException('Unauthenticated.');
        }

        $requestedIds = array_values(array_unique(array_map('intval', $requestedIds)));
        if ($requestedIds === []) {
            return [];
        }

        $accessibleIds = $this->resolveAccessibleEmployeeIds($sectorId, null, $requireDeviceRegistered);

        return array_values(array_intersect($requestedIds, $accessibleIds));
    }

    /**
     * Scope for a tokenless integration read.
     *
     * The route is allow-listed for service-to-service reads (no user JWT), so
     * there is no authenticated user for filterToAccessibleEmployeeIds() to
     * intersect against — it throws, and the controller turned that into a 403
     * for every call. Bound the read to employees that exist and are approved
     * instead.
     *
     * Sector is deliberately NOT re-checked here: callers derive their employee
     * set from their own mirror, so a disagreement between the two mirrors would
     * empty the batch and turn it back into an empty 403. Sector narrowing is
     * applied by the read itself, which keeps rows whose sectorId is null.
     *
     * @param  array<int>  $requestedIds
     * @return array<int>
     */
    public function filterToExistingEmployeeIds(array $requestedIds): array
    {
        $requestedIds = array_values(array_unique(array_map('intval', $requestedIds)));
        if ($requestedIds === []) {
            return [];
        }

        $ids = EmployeeFacility::query()
            ->select('employeeId')
            ->distinct()
            ->whereIn('employeeId', $requestedIds)
            ->whereRaw('LOWER(status) = ?', ['approved'])
            ->pluck('employeeId')
            ->unique()
            ->values()
            ->all();

        sort($ids, SORT_NUMERIC);

        return $ids;
    }

    /**
     * @param  array<int>|null  $filterIds
     * @return array<int>
     */
    public function resolveAccessibleEmployeeIds(?int $sectorId, ?array $filterIds = null, bool $requireDeviceRegistered = false): array
    {
        $accessibleQuery = EmployeeFacility::query()->select('employeeId')->distinct();
        $accessibleQuery = $this->applySectorFilter($accessibleQuery);
        if ($sectorId !== null) {
            $accessibleQuery->where('sectorId', $sectorId);
        }
        $accessibleQuery->whereRaw('LOWER(status) = ?', ['approved']);

        if ($requireDeviceRegistered) {
            $accessibleQuery->whereZktecoDeviceRegistered();
        }

        $accessibleIds = $accessibleQuery->pluck('employeeId')->unique()->values()->all();

        if ($filterIds !== null && count($filterIds) > 0) {
            $accessibleIds = array_values(array_intersect($accessibleIds, $filterIds));
        }

        sort($accessibleIds, SORT_NUMERIC);

        return $accessibleIds;
    }

    /**
     * @return array<int>|null
     */
    private function parseEmployeeIdsFilter(Request $request): ?array
    {
        if (! $request->filled('employee_ids')) {
            return null;
        }

        $raw = $request->input('employee_ids');
        if (is_array($raw)) {
            return array_values(array_unique(array_filter(array_map('intval', $raw))));
        }
        if (is_string($raw) && $raw !== '') {
            return array_values(array_unique(array_filter(array_map('intval', explode(',', $raw)))));
        }

        return null;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<int, array<string, NewAttendanceDetail>>
     */
    public function bulkDetailsMap(array $employeeIds, Carbon $start, Carbon $end, ?int $sectorId): array
    {
        $map = [];

        $q = NewAttendanceDetail::query()
            ->whereIn('employeeId', $employeeIds)
            ->whereBetween('attDate', [$start->toDateString(), $end->toDateString()]);

        if ($sectorId !== null) {
            // Null-sector sheet rows survive a sector-scoped read, matching
            // bulkRequestsMap: the employee set is already sector-scoped by
            // the controller, so a null sector here means "written before
            // sector stamping", not "another sector's row".
            $q->where(function ($q) use ($sectorId) {
                $q->where('sectorId', $sectorId)->orWhereNull('sectorId');
            });
        }

        foreach ($q->get() as $d) {
            $eid = (int) $d->employeeId;
            $day = Carbon::parse($d->attDate)->format('Y-m-d');
            $map[$eid][$day] = $d;
        }

        return $map;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<int, array<string, array{first: Carbon|null, last: Carbon|null}>>
     */
    public function bulkLogsMap(array $employeeIds, Carbon $start, Carbon $end): array
    {
        $map = [];
        if (! Schema::hasTable('new_attendance_logs')) {
            return $map;
        }

        $logStart = $start->copy();
        $logEnd = $end->copy()->endOfDay();

        $rows = DB::table('new_attendance_logs')
            ->whereIn('employeeId', $employeeIds)
            ->where('logTime', '>=', $logStart)
            ->where('logTime', '<=', $logEnd)
            ->select('employeeId')
            ->selectRaw('DATE(logTime) as day_date')
            ->selectRaw('MIN(logTime) as first_log')
            ->selectRaw('MAX(logTime) as last_log')
            ->groupBy('employeeId', 'day_date')
            ->get();

        foreach ($rows as $row) {
            $eid = (int) $row->employeeId;
            $map[$eid][$row->day_date] = [
                'first' => $row->first_log ? Carbon::parse($row->first_log) : null,
                'last' => $row->last_log ? Carbon::parse($row->last_log) : null,
            ];
        }

        return $map;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<int, array<string, object>>
     */
    public function bulkRequestsMap(array $employeeIds, Carbon $start, Carbon $end, ?int $sectorId): array
    {
        $map = [];
        if (! Schema::hasTable('new_attendance_requests')) {
            return $map;
        }

        $q = DB::table('new_attendance_requests')
            ->whereIn('employeeId', $employeeIds)
            ->whereBetween('attDate', [$start->toDateString(), $end->toDateString()])
            ->whereNull('deleted_at')
            ->orderByDesc('id');

        if ($sectorId !== null) {
            // A punch recorded before a sector transfer — or one whose facility
            // row was not approved at punch time — has sectorId = null. Excluding
            // it here is what made a perfectly valid mobile punch disappear from
            // a sector-scoped grid, so the row is kept and narrowed by the
            // employee-id set instead (that set is already sector-scoped).
            $q->where(function ($q) use ($sectorId) {
                $q->where('sectorId', $sectorId)->orWhereNull('sectorId');
            });
        }

        // Directional GPS/device columns arrive with later migrations. A database restored
        // from an older dump (the local Docker stack is one) would otherwise make the whole
        // grid fail with "Unknown column", so only select what this schema actually has.
        $requestColumns = [
            'id', 'employeeId', 'attDate',
            'requestedInTime', 'requestedOutTime',
            'requestedInDeviceType', 'requestedInDeviceIdentifier',
            'requestedOutDeviceType', 'requestedOutDeviceIdentifier',
            'requestedInBiometricMethod', 'requestedOutBiometricMethod',
            'status', 'requestType', 'lat', 'lng', 'address',
        ];
        foreach ([
            'requestedInLat', 'requestedInLng', 'requestedInAddress',
            'requestedOutLat', 'requestedOutLng', 'requestedOutAddress',
        ] as $optionalColumn) {
            if (Schema::hasColumn('new_attendance_requests', $optionalColumn)) {
                $requestColumns[] = $optionalColumn;
            }
        }

        foreach ($q->get($requestColumns) as $reqRow) {
            $eid = (int) $reqRow->employeeId;
            $key = Carbon::parse($reqRow->attDate)->format('Y-m-d');
            if (! isset($map[$eid][$key])) {
                $map[$eid][$key] = $reqRow;
            }
        }

        return $map;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<int, array{designationName: string|null, joiningDate: string|null}>
     */
    public function loadEmployeeFacilityMeta(array $employeeIds, ?int $sectorId): array
    {
        $q = EmployeeFacility::query()
            ->with('designation')
            ->whereIn('employeeId', $employeeIds)
            ->whereRaw('LOWER(status) = ?', ['approved']);

        if ($sectorId !== null) {
            $q->where('sectorId', $sectorId);
        }

        $q->orderByDesc('id');

        $out = [];
        foreach ($q->get() as $f) {
            $eid = (int) $f->employeeId;
            if (isset($out[$eid])) {
                continue;
            }
            $join = $f->jDate ?? $f->fDate;
            $out[$eid] = [
                'designationName' => $f->designation?->name,
                'joiningDate' => $join ? Carbon::parse($join)->toDateString() : null,
            ];
        }

        // Employees vetted outside a sector scope (integration reads) can miss
        // the sector filter above; without a joining date their pre-joining
        // days flip nonworking -> absent. Fall back to the latest approved
        // facility overall for the joining date only.
        if ($sectorId !== null && count($out) < count(array_unique($employeeIds))) {
            $missing = array_values(array_diff(array_unique(array_map('intval', $employeeIds)), array_keys($out)));
            if ($missing !== []) {
                $fallback = EmployeeFacility::query()
                    ->whereIn('employeeId', $missing)
                    ->whereRaw('LOWER(status) = ?', ['approved'])
                    ->orderByDesc('id')
                    ->get(['employeeId', 'jDate', 'fDate']);

                foreach ($fallback as $f) {
                    $eid = (int) $f->employeeId;
                    if (isset($out[$eid])) {
                        continue;
                    }
                    $join = $f->jDate ?? $f->fDate;
                    $out[$eid] = [
                        'designationName' => null,
                        'joiningDate' => $join ? Carbon::parse($join)->toDateString() : null,
                    ];
                }
            }
        }

        return $out;
    }

    /**
     * @param  array<int>  $employeeIds
     * @return array<int, string>
     */
    public function loadEmployeeNames(array $employeeIds): array
    {
        $rows = Employee::query()
            ->whereIn('id', $employeeIds)
            ->get(['id', 'first_name', 'last_name', 'emp_id']);

        $out = [];
        foreach ($rows as $emp) {
            $out[(int) $emp->id] = trim(($emp->first_name ?? '').' '.($emp->last_name ?? ''))
                .' ('.($emp->emp_id ?? $emp->id).')';
        }

        return $out;
    }
}
