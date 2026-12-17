<?php

namespace App\Traits;

use App\Models\User;
use App\Models\UserManagesSectors;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

trait EnforcesMobileEmployeeScope
{
    protected function isHrOrAdmin(): bool
    {
        $user = auth()->user();
        if (! $user) {
            return false;
        }

        if ($user->isAdmin || $user->isSuperAdmin) {
            return true;
        }

        return UserManagesSectors::query()
            ->where('userId', $user->id)
            ->exists();
    }

    protected function authenticatedEmployeeId(): ?int
    {
        $user = auth()->user();
        if (! $user || ! is_numeric($user->employeeId)) {
            return null;
        }

        return (int) $user->employeeId;
    }

    /**
     * Resolve employee scope for shared web + mobile leave APIs.
     * Regular employees are always forced to their own employeeId.
     * HR/admin: use the requested employeeId when present; null when empty
     * so web index lists are not auto-scoped to the logged-in employee.
     * (Attandance_App always sends an explicit employeeId.)
     */
    protected function resolveScopedEmployeeId(Request $request, ?string $param = 'employeeId'): ?int
    {
        $requested = $request->input($param);
        $requestedId = is_numeric($requested) ? (int) $requested : null;
        $ownId = $this->authenticatedEmployeeId();

        if ($this->isHrOrAdmin()) {
            return $requestedId;
        }

        return $ownId;
    }

    protected function denyIfEmployeeScopeMismatch(Request $request, ?string $param = 'employeeId'): ?JsonResponse
    {
        if ($this->isHrOrAdmin()) {
            return null;
        }

        $ownId = $this->authenticatedEmployeeId();
        if ($ownId === null) {
            return response()->json([
                'success' => false,
                'message' => 'No employee record linked to this account.',
            ], 403);
        }

        $requested = $request->input($param);
        if ($requested !== null && (int) $requested !== $ownId) {
            return response()->json([
                'success' => false,
                'message' => 'You may only access your own employee records.',
            ], 403);
        }

        return null;
    }
}
