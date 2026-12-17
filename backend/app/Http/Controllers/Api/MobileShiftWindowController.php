<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ShiftWindowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Shift window for the authenticated employee.
 *
 * The app pre-flights this before opening the camera so it can explain the
 * refusal itself; the server still re-evaluates on submit.
 */
class MobileShiftWindowController extends Controller
{
    public function __construct(private ShiftWindowService $shiftWindow)
    {
    }

    public function show(Request $request): JsonResponse
    {
        $user = auth()->user() ?: $request->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        if ($employeeId === null) {
            return response()->json([
                'success' => false,
                'message' => 'Authenticated user is not linked to an employee.',
            ], 422);
        }

        return response()->json(array_merge(
            ['success' => true],
            $this->shiftWindow->payload($employeeId)
        ), 200);
    }
}
