<?php

namespace App\Services\Attendance;

use App\Models\NewAttendanceDetail;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Builds one row per calendar day with in/out, working minutes, and late minutes.
 * Primary source: new_attendance_details (lateMinutes/workMinutes as stored by dual-write pipeline).
 * Enrichment: min/max logTime from new_attendance_logs when detail times are missing.
 * Fallback: new_attendance_requests (requestedInTime / requestedOutTime), including pending self-punch,
 * so rows match what the Attendance Requests UI shows before HR approval.
 */
class SingleEmployeeDailyAttendanceService
{
    public const MAX_RANGE_DAYS = 400;

    public function build(string $startDate, string $endDate, int $employeeId, ?int $sectorId = null): array
    {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();

        if ($start->gt($end)) {
            return [
                'rows' => [],
                'totals' => [
                    'totalWorkingMinutes' => 0,
                    'totalLateMinutes' => 0,
                ],
            ];
        }

        if ($start->diffInDays($end) > self::MAX_RANGE_DAYS) {
            throw new \InvalidArgumentException(
                'Date range cannot exceed '.self::MAX_RANGE_DAYS.' days.'
            );
        }

        $detailsQuery = NewAttendanceDetail::query()
            ->where('employeeId', $employeeId)
            ->whereBetween('attDate', [$start->toDateString(), $end->toDateString()]);

        if ($sectorId !== null) {
            $detailsQuery->where('sectorId', $sectorId);
        }

        $byDate = [];
        foreach ($detailsQuery->get() as $d) {
            $key = Carbon::parse($d->attDate)->format('Y-m-d');
            $byDate[$key] = $d;
        }

        $logsByDate = $this->loadLogsGroupedByDate($employeeId, $start, $end);
        $requestsByDate = $this->loadRequestsGroupedByDate($employeeId, $start, $end, $sectorId);

        $period = CarbonPeriod::create($start->toDateString(), $end->toDateString());

        $outRows = [];
        $totalWorking = 0;
        $totalLate = 0;

        foreach ($period as $date) {
            $dayStr = $date->format('Y-m-d');
            $requestRow = $requestsByDate[$dayStr] ?? null;
            $merged = $this->mergeSourcesForDay(
                $byDate[$dayStr] ?? null,
                $logsByDate[$dayStr] ?? null,
                $requestRow
            );

            $totalWorking += $merged['workMinutes'];
            $totalLate += $merged['lateMinutes'];

            $outRows[] = [
                'date' => $dayStr,
                'inTime' => $this->formatDt($merged['inTime']),
                'outTime' => $this->formatDt($merged['outTime']),
                'workMinutes' => $merged['workMinutes'],
                'lateMinutes' => $merged['lateMinutes'],
                'attendanceType' => $merged['attendanceType'],
                'inDeviceType' => $requestRow?->requestedInDeviceType,
                'inDeviceIdentifier' => $requestRow?->requestedInDeviceIdentifier,
                'inBiometricMethod' => $requestRow?->requestedInBiometricMethod,
                'outDeviceType' => $requestRow?->requestedOutDeviceType,
                'outDeviceIdentifier' => $requestRow?->requestedOutDeviceIdentifier,
                'outBiometricMethod' => $requestRow?->requestedOutBiometricMethod,
                'lat' => $requestRow?->lat,
                'lng' => $requestRow?->lng,
                'address' => $requestRow?->address,
            ];
        }

        return [
            'rows' => $outRows,
            'totals' => [
                'totalWorkingMinutes' => $totalWorking,
                'totalLateMinutes' => $totalLate,
            ],
        ];
    }

    /**
     * Merge detail row + logs + attendance request for one calendar day (Carbon in/out internally).
     *
     * @param  \App\Models\NewAttendanceDetail|null  $detail
     * @param  array{first: \Carbon\Carbon|null, last: \Carbon\Carbon|null}|null  $logs
     * @param  object|null  $requestRow
     * @return array{inTime: \Carbon\Carbon|null, outTime: \Carbon\Carbon|null, workMinutes: int, lateMinutes: int, attendanceType: string|null}
     */
    public function mergeSourcesForDay($detail, ?array $logs, $requestRow): array
    {
        $inTime = null;
        $outTime = null;
        $workMinutes = 0;
        $lateMinutes = 0;
        $attendanceType = null;

        if ($detail) {
            $lateMinutes = (int) ($detail->lateMinutes ?? 0);
            $attendanceType = $detail->attendanceType;
            $inTime = $this->blankToNullPunch($detail->inTime);
            $outTime = $this->blankToNullPunch($detail->outTime);
            $workMinutes = (int) ($detail->workMinutes ?? 0);

            // Requests fill before logs: a single published log would otherwise
            // set in == out and block the request's real out-punch (and zero the
            // work span). Precedence per side is detail > request > logs.
            [$inTime, $outTime, $workMinutes] = $this->mergeRequestTimes(
                $requestRow,
                $inTime,
                $outTime,
                $workMinutes
            );

            if ($logs !== null) {
                if ($inTime === null) {
                    $inTime = $logs['first'];
                }
                if ($outTime === null) {
                    $outTime = $logs['last'];
                }
            }

            if ($workMinutes <= 0 && $inTime && $outTime && $outTime->greaterThan($inTime)) {
                $workMinutes = $this->minutesBetween($inTime, $outTime);
            }
        } elseif ($logs !== null) {
            $inTime = $logs['first'];
            $outTime = $logs['last'];
            $lateMinutes = 0;
            if ($inTime && $outTime && $outTime->greaterThan($inTime)) {
                $workMinutes = $this->minutesBetween($inTime, $outTime);
            }

            [$inTime, $outTime, $workMinutes] = $this->mergeRequestTimes(
                $requestRow,
                $inTime,
                $outTime,
                $workMinutes
            );
        } elseif ($requestRow !== null) {
            $rin = $requestRow->requestedInTime ? Carbon::parse($requestRow->requestedInTime) : null;
            $rout = $requestRow->requestedOutTime ? Carbon::parse($requestRow->requestedOutTime) : null;
            $inTime = $rin;
            $outTime = $rout;
            $lateMinutes = 0;
            if ($inTime && $outTime && $outTime->greaterThan($inTime)) {
                $workMinutes = $this->minutesBetween($inTime, $outTime);
            }
        }

        $inCarbon = null;
        if ($inTime !== null) {
            $inCarbon = $inTime instanceof Carbon ? $inTime : Carbon::parse($inTime);
        }
        $outCarbon = null;
        if ($outTime !== null) {
            $outCarbon = $outTime instanceof Carbon ? $outTime : Carbon::parse($outTime);
        }

        $workMinutes = (int) round(max(0, $workMinutes));
        $attendanceType = $this->normalizeEmptyPresentType(
            $attendanceType,
            $inCarbon,
            $outCarbon,
            $workMinutes
        );

        return [
            'inTime' => $inCarbon,
            'outTime' => $outCarbon,
            'workMinutes' => $workMinutes,
            'lateMinutes' => $lateMinutes,
            'attendanceType' => $attendanceType,
        ];
    }

    /**
     * Team Attendance is punch-truth: HR-sheet Present with no punches becomes Absent.
     * Holiday / Leave unchanged.
     */
    public function normalizeEmptyPresentType(
        mixed $attendanceType,
        ?Carbon $inTime,
        ?Carbon $outTime,
        int $workMinutes,
    ): mixed {
        $typeLower = strtolower(trim((string) ($attendanceType ?? '')));
        if ($typeLower !== 'present' && $typeLower !== 'p') {
            return $attendanceType;
        }

        if ($inTime === null && $outTime === null && $workMinutes <= 0) {
            return 'absent';
        }

        return $attendanceType;
    }

    /**
     * Treat blank strings as no punch (ERP/proxy edge cases).
     */
    public function blankToNullPunch(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }
        if (is_string($value) && trim($value) === '') {
            return null;
        }

        return $value;
    }

    private function minutesBetween(Carbon $in, Carbon $out): int
    {
        if (! $out->greaterThan($in)) {
            return 0;
        }

        return (int) round($in->diffInMinutes($out));
    }

    /**
     * Late arrival vs office start + tolerance on the same calendar date as the punch (app timezone).
     */
    public function computeDynamicLateMinutes(?Carbon $inTime, string $dayStr, string $officeStartHi, int $toleranceMinutes): int
    {
        if ($inTime === null) {
            return 0;
        }

        $officeStartHi = trim($officeStartHi);
        if ($officeStartHi === '') {
            return 0;
        }

        try {
            $deadline = Carbon::parse($dayStr.' '.$officeStartHi)->addMinutes(max(0, $toleranceMinutes));
        } catch (\Throwable $e) {
            return 0;
        }

        $in = $inTime->copy()->timezone(config('app.timezone'));

        if ($in->lte($deadline)) {
            return 0;
        }

        return (int) $deadline->diffInMinutes($in);
    }

    /**
     * @return array<string, array{first: Carbon|null, last: Carbon|null}>
     */
    public function loadLogsGroupedByDate(int $employeeId, Carbon $start, Carbon $end): array
    {
        $logsByDate = [];
        if (! Schema::hasTable('new_attendance_logs')) {
            return $logsByDate;
        }

        $logStart = $start->copy();
        $logEnd = $end->copy()->endOfDay();
        $rows = DB::table('new_attendance_logs')
            ->where('employeeId', $employeeId)
            ->where('logTime', '>=', $logStart)
            ->where('logTime', '<=', $logEnd)
            ->selectRaw('DATE(logTime) as day_date')
            ->selectRaw('MIN(logTime) as first_log')
            ->selectRaw('MAX(logTime) as last_log')
            ->groupBy('day_date')
            ->get();

        foreach ($rows as $row) {
            $logsByDate[$row->day_date] = [
                'first' => $row->first_log ? Carbon::parse($row->first_log) : null,
                'last' => $row->last_log ? Carbon::parse($row->last_log) : null,
            ];
        }

        return $logsByDate;
    }

    /**
     * @return array<string, object>
     */
    public function loadRequestsGroupedByDate(int $employeeId, Carbon $start, Carbon $end, ?int $sectorId): array
    {
        $requestsByDate = [];
        if (! Schema::hasTable('new_attendance_requests')) {
            return $requestsByDate;
        }

        $reqQuery = DB::table('new_attendance_requests')
            ->where('employeeId', $employeeId)
            ->whereBetween('attDate', [$start->toDateString(), $end->toDateString()])
            ->whereNull('deleted_at')
            ->orderByDesc('id');

        if ($sectorId !== null) {
            $reqQuery->where('sectorId', $sectorId);
        }

        foreach ($reqQuery->get(['id', 'attDate', 'requestedInTime', 'requestedOutTime', 'requestedInDeviceType', 'requestedInDeviceIdentifier', 'requestedOutDeviceType', 'requestedOutDeviceIdentifier', 'requestedInBiometricMethod', 'requestedOutBiometricMethod', 'lat', 'lng', 'address']) as $reqRow) {
            $key = Carbon::parse($reqRow->attDate)->format('Y-m-d');
            if (! isset($requestsByDate[$key])) {
                $requestsByDate[$key] = $reqRow;
            }
        }

        return $requestsByDate;
    }

    /**
     * Fill missing in/out from attendance requests (pending or approved self-punch rows).
     *
     * @param  object|null  $requestRow  stdClass from query builder
     * @return array{0: Carbon|null, 1: Carbon|null, 2: int}
     */
    private function mergeRequestTimes($requestRow, $inTime, $outTime, int $workMinutes): array
    {
        if ($requestRow === null) {
            return [$inTime, $outTime, $workMinutes];
        }

        $rin = $requestRow->requestedInTime ? Carbon::parse($requestRow->requestedInTime) : null;
        $rout = $requestRow->requestedOutTime ? Carbon::parse($requestRow->requestedOutTime) : null;

        if ($inTime === null && $rin !== null) {
            $inTime = $rin;
        }
        if ($outTime === null && $rout !== null) {
            $outTime = $rout;
        }

        if ($workMinutes <= 0 && $inTime && $outTime && $outTime->greaterThan($inTime)) {
            $workMinutes = $this->minutesBetween($inTime, $outTime);
        }

        return [$inTime, $outTime, $workMinutes];
    }

    public function formatDt($value): ?string
    {
        if ($value === null) {
            return null;
        }
        if ($value instanceof Carbon) {
            return $value->format('Y-m-d H:i:s');
        }

        return Carbon::parse($value)->format('Y-m-d H:i:s');
    }
}
