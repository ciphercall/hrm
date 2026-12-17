<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\HolidayResource;
use App\Models\EmployeeFacility;
use App\Models\Holiday;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MobileHolidayController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user();
        $employeeId = is_numeric($user?->employeeId) ? (int) $user->employeeId : null;

        $departmentId = null;
        if ($employeeId !== null) {
            $facility = EmployeeFacility::query()
                ->where('employeeId', $employeeId)
                ->where('status', 'approved')
                ->latest('id')
                ->first();

            $departmentId = $facility?->departmentId;
        }

        $query = Holiday::query()
            ->where('status', 'approved')
            ->latest('startDate');

        if ($departmentId !== null) {
            $query->where(function ($inner) use ($departmentId) {
                $inner->where('depHoliday', $departmentId)
                    ->orWhereNull('depHoliday')
                    ->orWhere('depHoliday', 0);
            });
        }

        if ($request->filled('from') && $request->filled('to')) {
            $query->where(function ($inner) use ($request) {
                $inner->whereBetween('startDate', [$request->input('from'), $request->input('to')])
                    ->orWhereBetween('endDate', [$request->input('from'), $request->input('to')])
                    ->orWhere(function ($q) use ($request) {
                        $q->where('startDate', '<=', $request->input('from'))
                            ->where('endDate', '>=', $request->input('to'));
                    });
            });
        }

        $holidays = $query->get();

        return response()->json([
            'success' => true,
            'message' => $holidays->isEmpty() ? 'No holidays found.' : 'Holidays fetched successfully.',
            'data' => HolidayResource::collection($holidays),
        ]);
    }
}
