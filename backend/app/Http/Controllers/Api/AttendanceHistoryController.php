<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EmployeeFacility;
use App\Services\Attendance\AttendanceHistoryReportService;
use App\Traits\SectorFilter;
use Illuminate\Http\Request;

class AttendanceHistoryController extends Controller
{
    use SectorFilter;

    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'start_date' => 'required|date',
                'end_date' => 'required|date|after_or_equal:start_date',
                'sector_id' => 'nullable|integer|exists:sectors,id',
                'employee_ids' => 'nullable',
                'office_start' => 'nullable|string|max:8',
                'tolerance_minutes' => 'nullable|integer|min:0|max:720',
                'absence_mode' => 'nullable|in:explicit,with_gaps',
                'punch_source' => 'nullable|in:biometric,manual,self,api,transfer',
                'edit_kind' => 'nullable|in:all,request,direct',
                'edit_status' => 'nullable|string|max:32',
                'leave_type_id' => 'nullable|integer',
                'leave_status' => 'nullable|string|max:32',
                'page' => 'nullable|integer|min:1',
                'per_page' => 'nullable|integer|min:1|max:'.AttendanceHistoryReportService::MAX_EMPLOYEES,
            ]);

            $officeStart = trim((string) ($validated['office_start'] ?? '09:00'));
            if (! preg_match('/^([01]?\d|2[0-3]):[0-5]\d$/', $officeStart)) {
                return response()->json([
                    'message' => 'office_start must be in H:mm or HH:mm format (e.g. 9:00 or 09:00).',
                ], 422);
            }

            $sectorId = isset($validated['sector_id']) ? (int) $validated['sector_id'] : null;
            $filterIds = $this->parseEmployeeIds($request->input('employee_ids'));

            $accessibleQuery = EmployeeFacility::query()->select('employeeId')->distinct();
            $accessibleQuery = $this->applySectorFilter($accessibleQuery);

            if ($sectorId !== null) {
                $accessibleQuery->where('sectorId', $sectorId);
            }

            $accessibleQuery->whereRaw('LOWER(status) = ?', ['approved']);

            if ($filterIds !== null && count($filterIds) > 0) {
                $accessibleQuery->whereIn('employeeId', $filterIds);
            }

            $accessibleIds = $accessibleQuery->pluck('employeeId')->unique()->values()->all();
            sort($accessibleIds, SORT_NUMERIC);

            $total = count($accessibleIds);
            $perPage = (int) ($validated['per_page'] ?? 100);
            if ($perPage < 1) {
                $perPage = 100;
            }
            if ($perPage > AttendanceHistoryReportService::MAX_EMPLOYEES) {
                $perPage = AttendanceHistoryReportService::MAX_EMPLOYEES;
            }

            $lastPage = $total === 0 ? 1 : (int) max(1, (int) ceil($total / $perPage));
            $page = (int) ($validated['page'] ?? 1);
            if ($page < 1) {
                $page = 1;
            }
            $page = $total > 0 ? min($page, $lastPage) : 1;

            $offset = ($page - 1) * $perPage;
            $pageIds = array_slice($accessibleIds, $offset, $perPage);

            $report = app(AttendanceHistoryReportService::class)->build(
                $pageIds,
                $validated['start_date'],
                $validated['end_date'],
                $sectorId,
                [
                    'office_start' => $officeStart,
                    'tolerance_minutes' => (int) ($validated['tolerance_minutes'] ?? 15),
                    'absence_mode' => $validated['absence_mode'] ?? 'with_gaps',
                    'punch_source' => $validated['punch_source'] ?? null,
                    'edit_kind' => $validated['edit_kind'] ?? 'all',
                    'edit_status' => $validated['edit_status'] ?? null,
                    'leave_type_id' => $validated['leave_type_id'] ?? null,
                    'leave_status' => $validated['leave_status'] ?? null,
                ],
                $request->bearerToken()
            );

            $report['meta']['total'] = $total;
            $report['meta']['page'] = $page;
            $report['meta']['per_page'] = $perPage;
            $report['meta']['last_page'] = $lastPage;

            return response()->json([
                'message' => 'Success!',
                'data' => $report,
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed!',
                'errors' => $e->errors(),
            ], 422);
        } catch (\InvalidArgumentException $e) {
            return \App\Support\ApiError::from($e, 'VALIDATION_FAILED', 'The submitted data is invalid.', 422);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Error occurred!', 500);
        }
    }

    /**
     * @return array<int, int>|null
     */
    private function parseEmployeeIds(mixed $raw): ?array
    {
        if ($raw === null) {
            return null;
        }

        if (is_array($raw)) {
            return array_values(array_unique(array_filter(array_map('intval', $raw))));
        }

        if (is_string($raw)) {
            $raw = trim($raw);
            if ($raw === '') {
                return null;
            }

            return array_values(array_unique(array_filter(array_map('intval', explode(',', $raw)))));
        }

        return null;
    }
}
