<?php

namespace App\Http\Controllers\Api\Integration;

use App\Http\Controllers\Controller;
use App\Services\Attendance\SingleEmployeeDailyAttendanceService;
use App\Services\Attendance\TeamAttendanceBulkReadService;
use Carbon\Carbon;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;

class TeamAttendanceIntegrationController extends Controller
{
    public function __construct(
        private TeamAttendanceBulkReadService $bulkRead
    ) {}

    public function attendanceDetailsBulk(Request $request)
    {
        $validated = $request->validate([
            'employee_ids' => 'required|array|min:1|max:500',
            'employee_ids.*' => 'integer',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'sector_id' => 'nullable|integer|exists:sectors,id',
        ]);

        $rangeError = $this->validateDateRange($validated['start_date'], $validated['end_date']);
        if ($rangeError !== null) {
            return response()->json(['message' => $rangeError], 422);
        }

        $employeeIds = $this->scopedEmployeeIds(
            array_values(array_unique(array_map('intval', $validated['employee_ids']))),
            isset($validated['sector_id']) ? (int) $validated['sector_id'] : null
        );
        if ($employeeIds === []) {
            return response()->json(['message' => 'You do not have access to the requested employees.'], 403);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => [
                'byEmployee' => $this->bulkRead->attendanceDetailsBulk(
                    $employeeIds,
                    $validated['start_date'],
                    $validated['end_date'],
                    isset($validated['sector_id']) ? (int) $validated['sector_id'] : null
                ),
            ],
        ], 200);
    }

    /**
     * Normalized mobile/terminal punch rows from new_attendance_requests.
     *
     * ZKTeco keeps its own Postgres copy of that table for terminal punches,
     * but the Android app writes to HRM — so the BFF needs this read to show a
     * mobile check-in at all.
     */
    public function attendanceRequestsBulk(Request $request)
    {
        $validated = $request->validate([
            'employee_ids' => 'required|array|min:1|max:500',
            'employee_ids.*' => 'integer',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'sector_id' => 'nullable|integer|exists:sectors,id',
        ]);

        $rangeError = $this->validateDateRange($validated['start_date'], $validated['end_date']);
        if ($rangeError !== null) {
            return response()->json(['message' => $rangeError], 422);
        }

        $requestedIds = array_values(array_unique(array_map('intval', $validated['employee_ids'])));
        $sectorId = isset($validated['sector_id']) ? (int) $validated['sector_id'] : null;

        // This route is allow-listed for tokenless service reads, so there is no
        // authenticated user for filterToAccessibleEmployeeIds() to scope
        // against — it would throw and turn every call into a 403. Use the
        // bounded integration scope instead; a JWT caller keeps the per-user
        // scope.
        $employeeIds = $request->attributes->get('integration_public_read') === true
            ? $this->bulkRead->filterToExistingEmployeeIds($requestedIds)
            : $this->scopedEmployeeIds($requestedIds, $sectorId);

        if ($employeeIds === []) {
            return response()->json(['message' => 'You do not have access to the requested employees.'], 403);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => [
                'byEmployee' => $this->bulkRead->attendanceRequestsBulk(
                    $employeeIds,
                    $validated['start_date'],
                    $validated['end_date'],
                    isset($validated['sector_id']) ? (int) $validated['sector_id'] : null
                ),
            ],
        ], 200);
    }

    public function attendanceLogsBulk(Request $request)
    {
        $validated = $request->validate([
            'employee_ids' => 'required|array|min:1|max:500',
            'employee_ids.*' => 'integer',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'sector_id' => 'nullable|integer|exists:sectors,id',
        ]);

        $rangeError = $this->validateDateRange($validated['start_date'], $validated['end_date']);
        if ($rangeError !== null) {
            return response()->json(['message' => $rangeError], 422);
        }

        $employeeIds = $this->scopedEmployeeIds(
            array_values(array_unique(array_map('intval', $validated['employee_ids']))),
            isset($validated['sector_id']) ? (int) $validated['sector_id'] : null
        );
        if ($employeeIds === []) {
            return response()->json(['message' => 'You do not have access to the requested employees.'], 403);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => [
                'byEmployee' => $this->bulkRead->attendanceLogsBulk(
                    $employeeIds,
                    $validated['start_date'],
                    $validated['end_date']
                ),
            ],
        ], 200);
    }

    public function employeeAttendanceMeta(Request $request)
    {
        $validated = $request->validate([
            'employee_ids' => 'required|array|min:1|max:500',
            'employee_ids.*' => 'integer',
            'sector_id' => 'nullable|integer|exists:sectors,id',
        ]);

        $employeeIds = $this->scopedEmployeeIds(
            array_values(array_unique(array_map('intval', $validated['employee_ids']))),
            isset($validated['sector_id']) ? (int) $validated['sector_id'] : null
        );
        if ($employeeIds === []) {
            return response()->json(['message' => 'You do not have access to the requested employees.'], 403);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => $this->bulkRead->employeeAttendanceMeta(
                $employeeIds,
                isset($validated['sector_id']) ? (int) $validated['sector_id'] : null
            ),
        ], 200);
    }

    public function accessibleEmployeeIds(Request $request)
    {
        try {
            $payload = $this->bulkRead->accessibleEmployeeIds($request);
        } catch (AuthenticationException $e) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        return response()->json([
            'message' => 'Success!',
            'data' => $payload,
        ], 200);
    }

    /**
     * @param  array<int>  $requestedIds
     * @return array<int>
     */
    private function scopedEmployeeIds(array $requestedIds, ?int $sectorId): array
    {
        try {
            return $this->bulkRead->filterToAccessibleEmployeeIds($requestedIds, $sectorId);
        } catch (AuthenticationException $e) {
            return [];
        }
    }

    private function validateDateRange(string $startDate, string $endDate): ?string
    {
        $start = Carbon::parse($startDate)->startOfDay();
        $end = Carbon::parse($endDate)->startOfDay();

        if ($start->diffInDays($end) > SingleEmployeeDailyAttendanceService::MAX_RANGE_DAYS) {
            return 'Date range cannot exceed '.SingleEmployeeDailyAttendanceService::MAX_RANGE_DAYS.' days.';
        }

        return null;
    }
}
