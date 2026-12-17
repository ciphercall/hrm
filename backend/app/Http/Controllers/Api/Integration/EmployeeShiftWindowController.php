<?php

namespace App\Http\Controllers\Api\Integration;

use App\Http\Controllers\Controller;
use App\Services\ShiftWindowService;
use App\Services\ZKTeco\ZktecoPinResolverService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Shift window for the ZKTeco companion app, resolved from a terminal PIN.
 *
 * Same payload as `GET /api/v1/mobile/shift-window` plus the pin and the
 * employee name, so the terminal app never needs its own copy of the rules.
 */
class EmployeeShiftWindowController extends Controller
{
    public function __construct(
        private ShiftWindowService $shiftWindow,
        private ZktecoPinResolverService $pinResolver
    ) {
    }

    public function show(Request $request): JsonResponse
    {
        $pin = trim((string) $request->query('pin', ''));

        if ($pin === '') {
            return response()->json([
                'success' => false,
                'message' => 'pin is required.',
            ], 422);
        }

        // Reuse the resolver behind GET /integration/zkteco/resolve-pin/{pin}
        // instead of duplicating the face-registration / emp_id lookup here.
        $profile = $this->pinResolver->resolveProfileFromPin($pin);

        if ($profile === null) {
            return response()->json([
                'success' => false,
                'message' => 'No employee found for the given ZKTeco PIN.',
            ], 404);
        }

        return response()->json(array_merge(
            ['success' => true],
            $this->shiftWindow->payload((int) $profile['employeeId']),
            [
                'pin' => $pin,
                'employee_name' => $profile['name'],
            ]
        ), 200);
    }

    /**
     * Batch shift windows for the team-attendance BFF: one request for a whole
     * grid page instead of one PIN lookup per employee. PIN is the HRM
     * employee id on this surface, so ids are taken as given.
     */
    public function bulk(Request $request): JsonResponse
    {
        $raw = $request->query('employee_ids', '');
        $ids = array_values(array_unique(array_filter(
            array_map('intval', is_array($raw) ? $raw : explode(',', (string) $raw)),
            fn (int $id) => $id > 0
        )));

        if ($ids === []) {
            return response()->json([
                'success' => false,
                'message' => 'employee_ids is required.',
            ], 422);
        }

        if (count($ids) > 500) {
            return response()->json([
                'success' => false,
                'message' => 'employee_ids may not contain more than 500 ids.',
            ], 422);
        }

        $grace = (int) config('attendance.checkin_grace_minutes', 15);

        return response()->json([
            'success' => true,
            'grace_minutes' => $grace,
            'shifts' => collect($this->shiftWindow->resolveMany($ids))
                ->map(fn (?array $shift) => $shift === null ? null : [
                    'name' => $shift['name'],
                    'start_time' => $shift['start_time'],
                    'end_time' => $shift['end_time'],
                ])
                ->all(),
        ], 200);
    }
}
