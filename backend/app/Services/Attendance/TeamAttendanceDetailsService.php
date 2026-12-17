<?php

namespace App\Services\Attendance;

use App\Models\EmployeeFacility;
use Carbon\Carbon;
use Carbon\CarbonPeriod;

class TeamAttendanceDetailsService
{
    public const MAX_EMPLOYEES = 500;

    public function __construct(
        private SingleEmployeeDailyAttendanceService $dayMerge,
        private TeamAttendanceBulkReadService $bulkRead,
        private AttendancePunchPolicyService $punchPolicy,
    ) {}

    /**
     * @param  array<int>  $employeeIds
     * @return array{employees: array<int, array<string, mixed>>}
     */
    public function build(
        array $employeeIds,
        string $startDate,
        string $endDate,
        ?int $sectorId,
        string $officeStart,
        int $toleranceMinutes
    ): array {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();

        if ($start->gt($end)) {
            return ['employees' => []];
        }

        if ($start->diffInDays($end) > SingleEmployeeDailyAttendanceService::MAX_RANGE_DAYS) {
            throw new \InvalidArgumentException(
                'Date range cannot exceed '.SingleEmployeeDailyAttendanceService::MAX_RANGE_DAYS.' days.'
            );
        }

        if (count($employeeIds) > self::MAX_EMPLOYEES) {
            throw new \InvalidArgumentException(
                'Too many employees (max '.self::MAX_EMPLOYEES.'). Narrow sector or date range.'
            );
        }

        $employeeIds = array_values(array_unique(array_map('intval', $employeeIds)));
        if (count($employeeIds) === 0) {
            return ['employees' => []];
        }

        $names = $this->bulkRead->loadEmployeeNames($employeeIds);
        $facilityMeta = $this->bulkRead->loadEmployeeFacilityMeta($employeeIds, $sectorId);

        $detailsMap = $this->bulkRead->bulkDetailsMap($employeeIds, $start, $end, $sectorId);
        $logsMap = $this->bulkRead->bulkLogsMap($employeeIds, $start, $end);
        $requestsMap = $this->bulkRead->bulkRequestsMap($employeeIds, $start, $end, $sectorId);

        $dayStrings = [];
        foreach (CarbonPeriod::create($start->toDateString(), $end->toDateString()) as $date) {
            $dayStrings[] = $date->format('Y-m-d');
        }
        $dayCount = count($dayStrings);
        $todayStr = now()->toDateString();

        $employees = [];

        foreach ($employeeIds as $eid) {
            $dailyRows = [];
            $totalWorking = 0;
            $totalDynamicLate = 0;
            $lateDayCount = 0;
            $holidayCount = 0;
            $leaveCount = 0;
            $presentCount = 0;
            $absentCount = 0;
            $nonWorkingCount = 0;

            // Resolved before the per-day loop so pre-joining days are not counted absent.
            $metaRow = $facilityMeta[$eid] ?? ['designationName' => null, 'joiningDate' => null];
            $joiningDateStr = $metaRow['joiningDate'] ?? null;
            $joiningDateStr = $joiningDateStr !== null ? Carbon::parse((string) $joiningDateStr)->toDateString() : null;

            foreach ($dayStrings as $dayStr) {
                $detail = $detailsMap[$eid][$dayStr] ?? null;
                $logs = $logsMap[$eid][$dayStr] ?? null;
                $requestRow = $requestsMap[$eid][$dayStr] ?? null;

                $merged = $this->dayMerge->mergeSourcesForDay($detail, $logs, $requestRow);
                // Shared punch policy: discard checkouts that are not at least
                // 2 minutes after the check-in before anything is accumulated.
                $merged = $this->punchPolicy->filterMergedDay($merged);
                $inCarbon = $merged['inTime'];
                $hasOutTime = $merged['outTime'] !== null;

                $dynamicLate = $this->dayMerge->computeDynamicLateMinutes(
                    $inCarbon,
                    $dayStr,
                    $officeStart,
                    $toleranceMinutes
                );

                $totalWorking += $merged['workMinutes'];
                $totalDynamicLate += $dynamicLate;

                $typeLower = strtolower(trim((string) ($merged['attendanceType'] ?? '')));
                $isHolidayRow = $typeLower === 'holiday';
                $storedLate = (int) ($merged['lateMinutes'] ?? 0);
                if (! $isHolidayRow && ($dynamicLate > 0 || $storedLate > 0)) {
                    $lateDayCount++;
                }

                $isWeekend = in_array(Carbon::parse($dayStr)->dayOfWeekIso, [5, 6], true);
                $isFuture = $dayStr > $todayStr;
                $beforeJoining = $joiningDateStr !== null && $dayStr < $joiningDateStr;
                $isNonWorking = $isWeekend || $isFuture || $beforeJoining;

                $category = self::categorizeDayForCounts($merged, $isNonWorking);
                if ($category === 'holiday') {
                    $holidayCount++;
                } elseif ($category === 'leave') {
                    $leaveCount++;
                } elseif ($category === 'present') {
                    $presentCount++;
                } elseif ($category === 'nonworking') {
                    $nonWorkingCount++;
                } else {
                    $absentCount++;
                }

                $dailyRows[] = [
                    'date' => $dayStr,
                    'inTime' => $this->dayMerge->formatDt($merged['inTime']),
                    'outTime' => $this->dayMerge->formatDt($merged['outTime']),
                    'workMinutes' => $merged['workMinutes'],
                    'lateMinutes' => $merged['lateMinutes'],
                    'dynamicLateMinutes' => $dynamicLate,
                    'attendanceType' => $merged['attendanceType'],
                    'inDeviceType' => $requestRow?->requestedInDeviceType,
                    'inDeviceIdentifier' => $requestRow?->requestedInDeviceIdentifier,
                    'inBiometricMethod' => $requestRow?->requestedInBiometricMethod,
                    // Out-side metadata only describes a surviving check-out.
                    'outDeviceType' => $hasOutTime ? $requestRow?->requestedOutDeviceType : null,
                    'outDeviceIdentifier' => $hasOutTime ? $requestRow?->requestedOutDeviceIdentifier : null,
                    'outBiometricMethod' => $hasOutTime ? $requestRow?->requestedOutBiometricMethod : null,
                    'lat' => $requestRow?->lat,
                    'lng' => $requestRow?->lng,
                    'address' => $requestRow?->address,
                    // Directional per-punch GPS (check-in falls back to the legacy triple,
                    // which only ever held the check-in fix). Columns are selected only
                    // when the schema has them, so older dumps yield nulls here.
                    'inLat' => $requestRow?->requestedInLat ?? $requestRow?->lat,
                    'inLng' => $requestRow?->requestedInLng ?? $requestRow?->lng,
                    'inAddress' => $requestRow?->requestedInAddress ?? $requestRow?->address,
                    'outLat' => $hasOutTime ? $requestRow?->requestedOutLat : null,
                    'outLng' => $hasOutTime ? $requestRow?->requestedOutLng : null,
                    'outAddress' => $hasOutTime ? $requestRow?->requestedOutAddress : null,
                ];
            }

            $meta = $metaRow;

            $employees[] = [
                'employeeId' => $eid,
                'employeeName' => $names[$eid] ?? ('Employee #'.$eid),
                'designationName' => $meta['designationName'],
                'joiningDate' => $joiningDateStr,
                'summary' => [
                    'totalWorkingMinutes' => $totalWorking,
                    'lateCount' => $lateDayCount,
                    'totalDynamicLateMinutes' => $totalDynamicLate,
                    'daysInRange' => $dayCount,
                    'totalWorkingDays' => $dayCount - $holidayCount - $nonWorkingCount,
                    'presentCount' => $presentCount,
                    'leaveCount' => $leaveCount,
                    'holidayCount' => $holidayCount,
                    'absentCount' => $absentCount,
                    'nonWorkingCount' => $nonWorkingCount,
                ],
                'dailyRows' => $dailyRows,
            ];
        }

        // Shared punch policy: device-sector matches on every daily row plus
        // check-in breakdown counts and refreshed totalWorkingMinutes on the
        // summary (additive keys only; existing summary shape is untouched).
        return ['employees' => $this->punchPolicy->apply($employees)];
    }

    /**
     * One category per calendar day for summary counts (holiday / leave / present / absent /
     * nonworking). When $isNonWorking is set (ISO Fri/Sat weekend, future day, or before the
     * employee joined) a day with no punch and no explicit absent/a type counts as
     * 'nonworking' instead of inflating absentCount — recorded facts (explicit absent type,
     * punches on a weekend) still win.
     *
     * @param  array{attendanceType: string|null, inTime: \Carbon\Carbon|null, outTime?: \Carbon\Carbon|null, workMinutes: int}  $merged
     */
    public static function categorizeDayForCounts(array $merged, bool $isNonWorking = false): string
    {
        $workMins = (int) ($merged['workMinutes'] ?? 0);
        $hasPunch = ($merged['inTime'] !== null)
            || (($merged['outTime'] ?? null) !== null)
            || $workMins > 0;

        // Punch-truth: a day with surviving punches counts Present regardless of
        // the stored sheet type (absent/holiday/leave rows with punches happen
        // after device punches are merged behind sheet rows). This keeps summary
        // counts identical to the grid's day letters. Type tokens below only
        // classify punchless days.
        if ($hasPunch) {
            return 'present';
        }

        $typeLower = strtolower(trim((string) ($merged['attendanceType'] ?? '')));
        if ($typeLower === 'holiday') {
            return 'holiday';
        }
        if ($typeLower === 'leave') {
            return 'leave';
        }

        return $isNonWorking ? 'nonworking' : 'absent';
    }
}
