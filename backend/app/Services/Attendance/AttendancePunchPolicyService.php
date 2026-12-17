<?php

namespace App\Services\Attendance;

use App\Models\EmployeeFacility;
use App\Models\NewAttendanceDevice;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;

/**
 * Shared punch policy for every attendance surface (team grid, ZKTeco overlay
 * proxy, attendance history report).
 *
 * Two rules live here so they can never diverge between services:
 *
 * 1. Checkout gap rule — a check-out is only trusted when it follows a real
 *    check-in by at least MIN_CHECKOUT_GAP_SECONDS (120s). Shorter, reversed,
 *    same-time, unparseable and orphan (no check-in) checkouts are discarded:
 *    outTime and every out-side field are cleared, workMinutes drops to 0, and
 *    an orphan Present/p row is re-typed absent (punch-truth, mirroring
 *    SingleEmployeeDailyAttendanceService::normalizeEmptyPresentType).
 *
 * 2. Device-sector judgement — each surviving punch side gets a
 *    `same` / `other` / `unknown` / `none` verdict against the approved
 *    `new_attendance_devices` registry and the employee's latest approved
 *    facility sector, plus per-employee check-in breakdown counts on the
 *    summary.
 */
class AttendancePunchPolicyService
{
    /** A check-out must be at least this many seconds after its check-in. */
    public const MIN_CHECKOUT_GAP_SECONDS = 120;

    public const BIOMETRIC_DEVICE_TYPES = ['zkteco', 'hikvision'];
    public const MOBILE_DEVICE_TYPES = ['android', 'mobile'];

    private const PRESENT_TOKENS = ['present', 'p'];

    /** Fields that only describe the check-out punch and die with it. */
    private const OUT_PUNCH_FIELDS = [
        'outDeviceType',
        'outDeviceIdentifier',
        'outBiometricMethod',
        'outLat',
        'outLng',
        'outAddress',
    ];

    /**
     * Apply the checkout gap rule to one merged day (Carbon or null times).
     * Valid >= 120s checkouts are returned untouched.
     *
     * @param  array<string, mixed>  $merged
     * @return array<string, mixed>
     */
    public function filterMergedDay(array $merged): array
    {
        $rawOut = $merged['outTime'] ?? null;

        $inTime = $this->toCarbon($merged['inTime'] ?? null);
        $outTime = $this->toCarbon($rawOut);

        $merged['inTime'] = $inTime;

        $outExists = $this->hasTimeValue($rawOut);
        $outRejected = $outExists && ($outTime === null || ! $this->isValidCheckout($inTime, $outTime));

        if ($outRejected) {
            $merged['outTime'] = null;
            $merged['workMinutes'] = 0;
            $merged['attendanceType'] = $this->normalizeEmptyPresentType(
                $merged['attendanceType'] ?? null,
                $inTime,
                null,
                0
            );

            return $merged;
        }

        $merged['outTime'] = $outExists ? $outTime : null;

        return $merged;
    }

    /**
     * Apply the full punch policy to a team-attendance / history employee list:
     * checkout filtering, out-field clearing, device matches, sector stamping
     * and summary breakdown counts.
     *
     * Pass explicit sector maps to skip DB loading (unit tests pass empty
     * arrays); pass null to load them from `employee_facilities` /
     * `new_attendance_devices`.
     *
     * @param  array<int, array<string, mixed>>  $employees
     * @param  array<int, int|string|null>|null  $employeeSectors
     * @param  array<string, array{sectorId?: int|null, ownerEmployeeId?: int|null}|int|null>|null  $deviceSectors
     * @return array<int, array<string, mixed>>
     */
    public function apply(array $employees, ?array $employeeSectors = null, ?array $deviceSectors = null): array
    {
        if ($employees === []) {
            return $employees;
        }

        if ($employeeSectors === null) {
            $employeeSectors = $this->loadEmployeeSectors($this->collectEmployeeIds($employees));
        }

        if ($deviceSectors === null) {
            $deviceSectors = $this->loadApprovedDeviceSectors();
        }

        $out = [];
        foreach ($employees as $employee) {
            if (! is_array($employee)) {
                $out[] = $employee;
                continue;
            }

            $out[] = $this->applyToEmployee($employee, $employeeSectors, $deviceSectors);
        }

        return $out;
    }

    /**
     * Pure check-in breakdown for one employee's daily rows. Rows without a
     * usable check-in are ignored; `outSectorCheckInCount` counts biometric
     * check-ins judged to a different sector than the employee's.
     *
     * @param  array<int, mixed>  $dailyRows
     * @return array<string, int>
     */
    public function checkInBreakdown(array $dailyRows): array
    {
        $counts = [
            'totalCheckInCount' => 0,
            'zktecoHikvisionCheckInCount' => 0,
            'mobileCheckInCount' => 0,
            'outSectorCheckInCount' => 0,
            'incompleteAttendanceCount' => 0,
            'otherCheckInCount' => 0,
        ];

        foreach ($dailyRows as $row) {
            if (! is_array($row)) {
                continue;
            }

            if ($this->toCarbon($row['inTime'] ?? null) === null) {
                continue;
            }

            $counts['totalCheckInCount']++;

            $deviceType = strtolower(trim((string) (is_scalar($row['inDeviceType'] ?? null) ? $row['inDeviceType'] : '')));
            $isBiometric = in_array($deviceType, self::BIOMETRIC_DEVICE_TYPES, true);
            $isMobile = in_array($deviceType, self::MOBILE_DEVICE_TYPES, true);

            if ($isBiometric) {
                $counts['zktecoHikvisionCheckInCount']++;

                if (($row['inDeviceMatch'] ?? null) === 'other') {
                    $counts['outSectorCheckInCount']++;
                }
            } elseif ($isMobile) {
                $counts['mobileCheckInCount']++;
            } else {
                $counts['otherCheckInCount']++;
            }

            if ($this->toCarbon($row['outTime'] ?? null) === null) {
                $counts['incompleteAttendanceCount']++;
            }
        }

        return $counts;
    }

    /**
     * Sum of numeric `workMinutes` across the surviving daily rows.
     *
     * @param  array<int, mixed>  $dailyRows
     */
    public function totalWorkingMinutes(array $dailyRows): int
    {
        $total = 0;

        foreach ($dailyRows as $row) {
            if (! is_array($row)) {
                continue;
            }

            $minutes = $row['workMinutes'] ?? 0;
            if (is_numeric($minutes)) {
                $total += (int) $minutes;
            }
        }

        return $total;
    }

    /**
     * Device-sector verdict for one punch side of a daily row. Mirrors the
     * historical AttendanceHistoryReportService semantics exactly:
     *
     * - no punch time on that side => 'none'
     * - missing device type/identifier, identifier 'multiple', or unapproved
     *   registry row => 'unknown'
     * - ZKTeco identifiers are normalized by stripping the `:pin` suffix
     * - employee sector + device sector both present => 'same' / 'other'
     *
     * @param  array<string, mixed>  $row
     * @param  array<string, array{sectorId?: int|null, ownerEmployeeId?: int|null}|int|null>  $deviceSectors
     */
    public function deviceMatchFor(array $row, string $side, ?int $employeeSector, array $deviceSectors): string
    {
        if ($this->toCarbon($row[$side.'Time'] ?? null) === null) {
            return 'none';
        }

        $type = $row[$side.'DeviceType'] ?? '';
        $identifier = $row[$side.'DeviceIdentifier'] ?? '';

        return $this->deviceMatch(
            is_scalar($type) ? (string) $type : '',
            is_scalar($identifier) ? (string) $identifier : '',
            $employeeSector,
            $deviceSectors
        );
    }

    /**
     * Pure device-sector verdict from the device fields (no punch-time check).
     *
     * @param  array<string, array{sectorId?: int|null, ownerEmployeeId?: int|null}|int|null>  $deviceSectors
     */
    public function deviceMatch(
        string $deviceType,
        string $deviceIdentifier,
        ?int $employeeSector,
        array $deviceSectors
    ): string {
        $deviceType = strtolower(trim($deviceType));
        $identifier = trim($deviceIdentifier);

        if ($deviceType === '' || $identifier === '' || $identifier === 'multiple') {
            return 'unknown';
        }

        if ($deviceType === 'zkteco') {
            $identifier = trim(explode(':', $identifier, 2)[0] ?? '');
            if ($identifier === '') {
                return 'unknown';
            }
        }

        $device = $deviceSectors[$deviceType.'|'.$identifier] ?? null;
        if ($device === null) {
            return 'unknown';
        }

        $deviceSector = is_array($device) ? ($device['sectorId'] ?? null) : $device;

        if ($employeeSector !== null && $deviceSector !== null && is_numeric($deviceSector)) {
            return (int) $deviceSector === $employeeSector ? 'same' : 'other';
        }

        return 'unknown';
    }

    /**
     * Punch-truth type normalization, identical to
     * SingleEmployeeDailyAttendanceService::normalizeEmptyPresentType:
     * Present/p with no punches and no work becomes Absent. Holiday/Leave and
     * already-absent types are untouched.
     */
    public function normalizeEmptyPresentType(
        mixed $attendanceType,
        ?Carbon $inTime,
        ?Carbon $outTime,
        int $workMinutes
    ): mixed {
        $typeLower = strtolower(trim((string) ($attendanceType ?? '')));
        if (! in_array($typeLower, self::PRESENT_TOKENS, true)) {
            return $attendanceType;
        }

        if ($inTime === null && $outTime === null && $workMinutes <= 0) {
            return 'absent';
        }

        return $attendanceType;
    }

    /**
     * Latest approved facility sector per employee — the ownership sector a
     * punch is judged against (same query/order the history report used).
     *
     * @param  array<int, int|string|null>  $employeeIds
     * @return array<int, int|null>
     */
    public function loadEmployeeSectors(array $employeeIds): array
    {
        $employeeIds = array_values(array_unique(array_filter(array_map('intval', $employeeIds))));
        $map = [];

        if ($employeeIds === [] || ! Schema::hasTable('employee_facilities')) {
            return $map;
        }

        $rows = EmployeeFacility::query()
            ->whereIn('employeeId', $employeeIds)
            ->whereRaw('LOWER(status) = ?', ['approved'])
            ->orderByDesc('id')
            ->get(['employeeId', 'sectorId']);

        foreach ($rows as $row) {
            $eid = (int) $row->employeeId;
            if (! isset($map[$eid])) {
                $map[$eid] = $row->sectorId !== null ? (int) $row->sectorId : null;
            }
        }

        return $map;
    }

    /**
     * Approved+active registry rows keyed by `deviceType|normalizedIdentifier`.
     * Latest id wins, so a newer approval replaces the sector mapping. ZKTeco
     * identifiers have the `:pin` suffix stripped.
     *
     * @return array<string, array{sectorId: int|null, ownerEmployeeId: int|null}>
     */
    public function loadApprovedDeviceSectors(): array
    {
        $map = [];

        try {
            if (! Schema::hasTable('new_attendance_devices')) {
                return $map;
            }

            $rows = NewAttendanceDevice::query()
                ->where('status', 'approved')
                ->where('active', true)
                ->whereNull('ignoredAt')
                ->orderByDesc('id')
                ->get(['deviceType', 'deviceIdentifier', 'sectorId', 'ownerEmployeeId']);
        } catch (\Throwable) {
            return [];
        }

        foreach ($rows as $device) {
            $deviceType = strtolower(trim((string) $device->deviceType));
            $identifier = trim((string) $device->deviceIdentifier);
            if ($deviceType === '' || $identifier === '') {
                continue;
            }
            if ($deviceType === 'zkteco') {
                $identifier = trim(explode(':', $identifier, 2)[0] ?? '');
            }
            $key = $deviceType.'|'.$identifier;
            if (! isset($map[$key])) {
                $map[$key] = [
                    'sectorId' => $device->sectorId !== null ? (int) $device->sectorId : null,
                    'ownerEmployeeId' => $device->ownerEmployeeId !== null ? (int) $device->ownerEmployeeId : null,
                ];
            }
        }

        return $map;
    }

    /**
     * Whether a check-out is trustworthy: real check-in, strictly later, and
     * at least MIN_CHECKOUT_GAP_SECONDS apart (exactly 120s is kept).
     */
    public function isValidCheckout(?Carbon $inTime, ?Carbon $outTime): bool
    {
        if ($inTime === null || $outTime === null) {
            return false;
        }

        $gapSeconds = $outTime->getTimestamp() - $inTime->getTimestamp();

        return $gapSeconds >= self::MIN_CHECKOUT_GAP_SECONDS;
    }

    /**
     * Normalize a punch time value (Carbon, DateTimeInterface, timestamp, or
     * string) to Carbon|null. Invalid/unparseable values return null instead
     * of throwing so malformed legacy rows never 500 the grid.
     */
    public function toCarbon(mixed $value): ?Carbon
    {
        if ($value === null) {
            return null;
        }

        if ($value instanceof Carbon) {
            return $value;
        }

        if ($value instanceof \DateTimeInterface) {
            return Carbon::instance($value);
        }

        if (is_int($value)) {
            try {
                return Carbon::createFromTimestamp($value);
            } catch (\Throwable) {
                return null;
            }
        }

        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);
        if ($value === '') {
            return null;
        }

        try {
            return Carbon::parse($value);
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * @param  array<int, mixed>  $employees
     * @return array<int, int>
     */
    private function collectEmployeeIds(array $employees): array
    {
        $ids = [];

        foreach ($employees as $employee) {
            if (! is_array($employee)) {
                continue;
            }

            $id = (int) ($employee['employeeId'] ?? 0);
            if ($id > 0) {
                $ids[] = $id;
            }
        }

        return array_values(array_unique($ids));
    }

    /**
     * @param  array<string, mixed>  $employee
     * @param  array<int, int|string|null>  $employeeSectors
     * @param  array<string, array{sectorId?: int|null, ownerEmployeeId?: int|null}|int|null>  $deviceSectors
     * @return array<string, mixed>
     */
    private function applyToEmployee(array $employee, array $employeeSectors, array $deviceSectors): array
    {
        $employeeId = (int) ($employee['employeeId'] ?? 0);

        if (array_key_exists($employeeId, $employeeSectors)) {
            $rawSector = $employeeSectors[$employeeId];
            $employeeSector = is_numeric($rawSector) ? (int) $rawSector : null;
        } elseif (isset($employee['sectorId']) && is_numeric($employee['sectorId'])) {
            // Overlay payloads may already carry their sector; keep it when no
            // approved facility row was found for the employee.
            $employeeSector = (int) $employee['sectorId'];
        } else {
            $employeeSector = null;
        }

        $employee['sectorId'] = $employeeSector;

        $rows = is_array($employee['dailyRows'] ?? null) ? $employee['dailyRows'] : [];

        $orphanPresentTransitions = 0;

        foreach ($rows as $index => $row) {
            if (! is_array($row)) {
                continue;
            }

            $wasPresent = in_array(
                strtolower(trim((string) ($row['attendanceType'] ?? ''))),
                self::PRESENT_TOKENS,
                true
            );
            $row = $this->applyToRow($row);
            if ($wasPresent && strtolower(trim((string) ($row['attendanceType'] ?? ''))) === 'absent') {
                $orphanPresentTransitions++;
            }
            $row['inDeviceMatch'] = $this->deviceMatchFor($row, 'in', $employeeSector, $deviceSectors);
            $row['outDeviceMatch'] = $this->deviceMatchFor($row, 'out', $employeeSector, $deviceSectors);
            $rows[$index] = $row;
        }

        $employee['dailyRows'] = $rows;

        $summary = is_array($employee['summary'] ?? null) ? $employee['summary'] : [];

        if ($orphanPresentTransitions > 0) {
            if (array_key_exists('presentCount', $summary)) {
                $summary['presentCount'] = max(0, (int) $summary['presentCount'] - $orphanPresentTransitions);
            }
            if (array_key_exists('absentCount', $summary)) {
                $summary['absentCount'] = (int) $summary['absentCount'] + $orphanPresentTransitions;
            }
        }

        $employee['summary'] = array_merge(
            $summary,
            $this->checkInBreakdown($rows),
            ['totalWorkingMinutes' => $this->totalWorkingMinutes($rows)]
        );

        return $employee;
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function applyToRow(array $row): array
    {
        $inTime = $this->toCarbon($row['inTime'] ?? null);
        if (($row['inTime'] ?? null) !== null && $inTime === null) {
            $row['inTime'] = null;
        }

        $rawOut = $row['outTime'] ?? null;

        if ($rawOut !== null && ! $this->hasTimeValue($rawOut)) {
            // Blank strings are stored "no punch" artifacts.
            $row['outTime'] = null;
            $rawOut = null;
        }

        $outTime = $this->toCarbon($rawOut);
        $hasValidCheckout = $rawOut !== null
            && $outTime !== null
            && $this->isValidCheckout($inTime, $outTime);

        if (! $hasValidCheckout) {
            $row['outTime'] = null;

            foreach (self::OUT_PUNCH_FIELDS as $field) {
                $row[$field] = null;
            }

            $row['workMinutes'] = 0;
            $row['outDeviceMatch'] = 'none';
            $row['attendanceType'] = $this->normalizeEmptyPresentType(
                $row['attendanceType'] ?? null,
                $inTime,
                null,
                0
            );
        }

        return $row;
    }

    private function hasTimeValue(mixed $value): bool
    {
        if ($value === null) {
            return false;
        }

        if (is_string($value)) {
            return trim($value) !== '';
        }

        return true;
    }
}
