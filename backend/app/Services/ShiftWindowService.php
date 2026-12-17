<?php

namespace App\Services;

use App\Models\EmployeeFacility;
use Carbon\Carbon;

/**
 * The single implementation of "where is this employee's shift, and is this
 * punch inside it".
 *
 * The facility lookup used to live in two places (the mobile controller's
 * check-in guard and the workflow service), which is how a terminal punch ended
 * up bypassing a rule the phone obeyed. Both now ask this service.
 */
class ShiftWindowService
{
    /**
     * Overtime tolerated after the shift end before an out-punch is reported as
     * 'after' instead of 'late'. Only the wording differs: terminal punches are
     * never refused, and an Android punch outside the window needs HR either way.
     */
    private const CLOSING_ALLOWANCE_MINUTES = 240;

    /** A deadline further ahead than this belongs to yesterday's night shift. */
    private const NIGHT_SHIFT_ROLLBACK_HOURS = 12;

    public function __construct(private InternetTimeService $internetTime)
    {
    }

    /**
     * The employee's active placement, which decides their shift.
     *
     * The latest approved `employee_facilities` row wins — the same row the
     * workflow service stores on the attendance request.
     */
    public function resolveFacility(int $employeeId): ?EmployeeFacility
    {
        return EmployeeFacility::query()
            ->with(['shift:id,shiftName,startTime,endTime'])
            ->where('employeeId', $employeeId)
            ->whereIn('status', ['approved', 'Approved'])
            ->orderByDesc('id')
            ->first();
    }

    /**
     * The shift of the employee's latest approved facility, or null when there
     * is no facility / no shift attached to it.
     *
     * @return array{id: int, name: string|null, start_time: string|null, end_time: string|null, sector_id: int|null}|null
     */
    public function resolve(int $employeeId): ?array
    {
        $facility = $this->resolveFacility($employeeId);
        $shift = $facility?->shift;

        if (! $shift) {
            return null;
        }

        $sectorId = $facility?->sectorId;

        return [
            'id' => (int) $shift->id,
            'name' => $shift->shiftName,
            'start_time' => $shift->startTime,
            'end_time' => $shift->endTime,
            'sector_id' => is_numeric($sectorId) ? (int) $sectorId : null,
        ];
    }

    /**
     * Batch form of resolve(): one grouped query for the whole id list instead
     * of one facility lookup per employee. Latest approved facility wins, same
     * as resolveFacility(). Employees without a shift are mapped to null.
     *
     * @param  array<int>  $employeeIds
     * @return array<int, array{id: int, name: string|null, start_time: string|null, end_time: string|null, sector_id: int|null}|null>
     */
    public function resolveMany(array $employeeIds): array
    {
        $ids = array_values(array_unique(array_filter(
            array_map('intval', $employeeIds),
            fn (int $id) => $id > 0
        )));

        if ($ids === []) {
            return [];
        }

        $facilities = EmployeeFacility::query()
            ->with(['shift:id,shiftName,startTime,endTime'])
            ->whereIn('employeeId', $ids)
            ->whereIn('status', ['approved', 'Approved'])
            ->orderByDesc('id')
            ->get()
            ->groupBy(fn (EmployeeFacility $facility) => (int) $facility->employeeId)
            ->map(fn ($rows) => $rows->first());

        $result = [];
        foreach ($ids as $id) {
            $facility = $facilities->get($id);
            $shift = $facility?->shift;

            if (! $shift) {
                $result[$id] = null;
                continue;
            }

            $sectorId = $facility?->sectorId;
            $result[$id] = [
                'id' => (int) $shift->id,
                'name' => $shift->shiftName,
                'start_time' => $shift->startTime,
                'end_time' => $shift->endTime,
                'sector_id' => is_numeric($sectorId) ? (int) $sectorId : null,
            ];
        }

        return $result;
    }

    /**
     * Evaluate the window for one direction at a given instant.
     *
     * @return array{state: string, shift: array|null, deadline: string|null, late_minutes: int, grace_minutes: int, at: string}
     */
    public function evaluate(int $employeeId, string $direction, Carbon $at): array
    {
        return $this->evaluateShift($this->resolve($employeeId), $direction, $at);
    }

    /** Same as evaluate(), anchored on internet time instead of a caller clock. */
    public function evaluateNow(int $employeeId, string $direction): array
    {
        return $this->evaluate($employeeId, $direction, $this->internetTime->now());
    }

    /**
     * Evaluate the window against an already-resolved shift.
     *
     * @param  array|null  $shift  as returned by resolve()
     * @return array{state: string, shift: array|null, deadline: string|null, late_minutes: int, grace_minutes: int, at: string}
     */
    public function evaluateShift(?array $shift, string $direction, Carbon $at): array
    {
        $direction = strtolower(trim($direction)) === 'out' ? 'out' : 'in';
        $grace = $this->graceMinutes($direction);
        $at = $at->copy()->setTimezone(config('app.timezone'));

        if (! is_array($shift) || empty($shift['start_time']) || ($direction === 'out' && empty($shift['end_time']))) {
            // No HR data: callers fail open. A missing shift must never lock an
            // employee out of the app or stop a terminal from recording a punch.
            return [
                'state' => 'no_shift',
                'shift' => $shift,
                'deadline' => null,
                'late_minutes' => 0,
                'grace_minutes' => $grace,
                'at' => $at->toIso8601String(),
            ];
        }

        $start = $this->anchorOn($at, (string) $shift['start_time']);
        if ($start->gt($at->copy()->addHours(self::NIGHT_SHIFT_ROLLBACK_HOURS))) {
            $start->subDay();
        }

        $end = empty($shift['end_time']) ? null : $this->anchorOn($at, (string) $shift['end_time']);
        if ($end !== null && $end->lt($start)) {
            $end->addDay();
        }

        $deadline = ($direction === 'in' ? $start->copy() : $end->copy())->addMinutes($grace);
        if ($deadline->gt($at->copy()->addHours(self::NIGHT_SHIFT_ROLLBACK_HOURS))) {
            $deadline->subDay();
        }

        $lateMinutes = 0;
        if ($at->gt($deadline)) {
            $lateMinutes = max(1, (int) floor(($at->getTimestamp() - $deadline->getTimestamp()) / 60));
        }

        if ($direction === 'in' && $at->lt($start)) {
            $state = 'before';
            $lateMinutes = 0;
        } else {
            $state = $lateMinutes > 0 ? 'late' : 'open';
        }

        if (
            $state === 'late'
            && $end !== null
            && $at->gt($end->copy()->addMinutes(self::CLOSING_ALLOWANCE_MINUTES))
        ) {
            $state = 'after';
        }

        return [
            'state' => $state,
            'shift' => $shift,
            'deadline' => $deadline->toIso8601String(),
            'late_minutes' => $lateMinutes,
            'grace_minutes' => $grace,
            'at' => $at->toIso8601String(),
        ];
    }

    /**
     * The payload shared by the mobile and ZKTeco shift-window endpoints.
     *
     * @return array<string, mixed>
     */
    public function payload(int $employeeId): array
    {
        $internetNow = $this->internetTime->now();
        $shift = $this->resolve($employeeId);

        return [
            'employee_id' => $employeeId,
            'shift' => $shift,
            'grace_minutes' => (int) config('attendance.checkin_grace_minutes', 15),
            'internet_time' => $internetNow->toIso8601String(),
            'timezone' => config('app.timezone'),
            'window' => [
                'in' => $this->evaluateShift($shift, 'in', $internetNow),
                'out' => $this->evaluateShift($shift, 'out', $internetNow),
            ],
        ];
    }

    public function graceMinutes(string $direction): int
    {
        $key = strtolower(trim($direction)) === 'out'
            ? 'attendance.checkout_grace_minutes'
            : 'attendance.checkin_grace_minutes';

        return (int) config($key, 15);
    }

    /**
     * Shifts are stored as a bare `time` with no date or zone, so anchor it to
     * the evaluation date in the application timezone.
     */
    private function anchorOn(Carbon $at, string $time): Carbon
    {
        return Carbon::parse($at->toDateString() . ' ' . $time, config('app.timezone'));
    }
}
