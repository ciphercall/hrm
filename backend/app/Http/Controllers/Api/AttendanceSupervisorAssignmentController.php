<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceSupervisorAssignment;
use App\Models\Employee;
use App\Models\EmployeeFacility;
use App\Models\User;
use App\Services\AttendanceRequestWorkflowService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceSupervisorAssignmentController extends Controller
{
    public function __construct(private AttendanceRequestWorkflowService $workflowService)
    {
    }

    public function index(Request $request)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can manage assignments.'], 403);
        }

        $query = AttendanceSupervisorAssignment::query()
            ->with([
                'sector:id,name',
                'leaderEmployee:id,emp_id,first_name,last_name,status',
                'subordinateEmployee:id,emp_id,first_name,last_name,status',
                'createdBy:id,name',
            ])
            ->latest('id');

        if ($request->filled('sectorId')) {
            $query->where('sectorId', (int) $request->sectorId);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $rows = $query->paginate((int) ($request->limit ?? 50));

        return response()->json([
            'message' => 'Attendance supervisor assignments fetched successfully.',
            'data' => collect($rows->items())->map(function (AttendanceSupervisorAssignment $row) {
                return $this->transform($row);
            })->values(),
            'meta' => [
                'total' => $rows->total(),
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
                'per_page' => $rows->perPage(),
            ],
        ], 200);
    }

    public function store(Request $request)
    {
        $request->validate([
            'sectorId' => 'required|integer|min:1',
            'leaderEmployeeId' => 'required|integer|min:1',
            'subordinateEmployeeId' => 'nullable|integer|min:1',
            'subordinateEmployeeIds' => 'nullable|array|min:1',
            'subordinateEmployeeIds.*' => 'integer|min:1',
            'effectiveFrom' => 'nullable|date',
            'note' => 'nullable|string|max:500',
        ]);

        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can manage assignments.'], 403);
        }

        $sectorId = (int) $request->sectorId;
        $leaderEmployeeId = (int) $request->leaderEmployeeId;
        $subordinateEmployeeIds = collect($request->input('subordinateEmployeeIds', []));
        if ($subordinateEmployeeIds->isEmpty() && $request->filled('subordinateEmployeeId')) {
            $subordinateEmployeeIds = collect([(int) $request->subordinateEmployeeId]);
        }

        $subordinateEmployeeIds = $subordinateEmployeeIds
            ->map(fn ($value) => (int) $value)
            ->filter(fn ($value) => $value > 0)
            ->unique()
            ->values();

        if ($subordinateEmployeeIds->isEmpty()) {
            return response()->json(['message' => 'Select at least one subordinate employee.'], 422);
        }

        if ($subordinateEmployeeIds->contains($leaderEmployeeId)) {
            return response()->json(['message' => 'A subordinate cannot supervise themselves.'], 422);
        }

        $this->ensureEmployeeExists($leaderEmployeeId);
        $this->ensureEmployeeAssignedToSector($leaderEmployeeId, $sectorId);

        foreach ($subordinateEmployeeIds as $subordinateEmployeeId) {
            $this->ensureEmployeeExists($subordinateEmployeeId);
            $this->ensureEmployeeAssignedToSector($subordinateEmployeeId, $sectorId);

            $duplicate = AttendanceSupervisorAssignment::query()
                ->active()
                ->where('sectorId', $sectorId)
                ->where('leaderEmployeeId', $leaderEmployeeId)
                ->where('subordinateEmployeeId', $subordinateEmployeeId)
                ->exists();

            if ($duplicate) {
                return response()->json([
                    'message' => 'At least one selected employee is already assigned to the selected leader in the chosen sector.',
                ], 422);
            }
        }

        $rowIds = DB::transaction(function () use ($request, $user, $sectorId, $leaderEmployeeId, $subordinateEmployeeIds) {
            $created = collect();

            foreach ($subordinateEmployeeIds as $subordinateEmployeeId) {
                AttendanceSupervisorAssignment::query()
                    ->active()
                    ->where('subordinateEmployeeId', $subordinateEmployeeId)
                    ->update([
                        'status' => 'inactive',
                        'effectiveTo' => now()->toDateString(),
                        'appBy' => $user->id,
                        'updated_at' => now(),
                    ]);

                $created->push(AttendanceSupervisorAssignment::create([
                    'sectorId' => $sectorId,
                    'leaderEmployeeId' => $leaderEmployeeId,
                    'subordinateEmployeeId' => $subordinateEmployeeId,
                    'status' => 'active',
                    'effectiveFrom' => $request->effectiveFrom ?? now()->toDateString(),
                    'note' => $request->note,
                    'crBy' => $user->id,
                    'appBy' => $user->id,
                ]));
            }

            return $created;
        });

        $rows = AttendanceSupervisorAssignment::query()
            ->with(['sector', 'leaderEmployee', 'subordinateEmployee', 'createdBy'])
            ->whereIn('id', $rowIds->pluck('id')->all())
            ->orderBy('id')
            ->get();

        return response()->json([
            'message' => 'Attendance supervisor assignment saved successfully.',
            'data' => $rows->map(fn (AttendanceSupervisorAssignment $row) => $this->transform($row))->values(),
        ], 201);
    }

    public function update(Request $request, int $id)
    {
        $request->validate([
            'sectorId' => 'required|integer|min:1',
            'leaderEmployeeId' => 'required|integer|min:1',
            'effectiveFrom' => 'nullable|date',
            'effectiveTo' => 'nullable|date',
            'status' => 'nullable|string|in:active,inactive',
            'note' => 'nullable|string|max:500',
        ]);

        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can manage assignments.'], 403);
        }

        $row = AttendanceSupervisorAssignment::query()->findOrFail($id);
        $sectorId = (int) $request->sectorId;
        $leaderEmployeeId = (int) $request->leaderEmployeeId;
        $this->ensureEmployeeExists($leaderEmployeeId);
        $this->ensureEmployeeAssignedToSector($leaderEmployeeId, $sectorId);
        $this->ensureEmployeeAssignedToSector((int) $row->subordinateEmployeeId, $sectorId);

        if ($leaderEmployeeId === (int) $row->subordinateEmployeeId) {
            return response()->json(['message' => 'A subordinate cannot supervise themselves.'], 422);
        }

        $duplicate = AttendanceSupervisorAssignment::query()
            ->active()
            ->where('id', '!=', $row->id)
            ->where('sectorId', $sectorId)
            ->where('leaderEmployeeId', $leaderEmployeeId)
            ->where('subordinateEmployeeId', $row->subordinateEmployeeId)
            ->exists();

        if ($duplicate) {
            return response()->json([
                'message' => 'This employee is already assigned to the selected leader in the selected sector.',
            ], 422);
        }

        $row->update([
            'sectorId' => $sectorId,
            'leaderEmployeeId' => $leaderEmployeeId,
            'effectiveFrom' => $request->effectiveFrom ?? $row->effectiveFrom,
            'effectiveTo' => array_key_exists('effectiveTo', $request->all()) ? $request->effectiveTo : $row->effectiveTo,
            'status' => $request->status ?? $row->status,
            'note' => $request->note ?? $row->note,
            'appBy' => $user->id,
        ]);

        $row->load(['sector', 'leaderEmployee', 'subordinateEmployee', 'createdBy']);

        return response()->json([
            'message' => 'Attendance supervisor assignment updated successfully.',
            'data' => $this->transform($row),
        ], 200);
    }

    public function destroy(int $id)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can manage assignments.'], 403);
        }

        $row = AttendanceSupervisorAssignment::query()->findOrFail($id);
        $row->update([
            'status' => 'inactive',
            'effectiveTo' => $row->effectiveTo ?? now()->toDateString(),
            'appBy' => $user->id,
        ]);
        $row->delete();

        return response()->json([
            'message' => 'Attendance supervisor assignment removed successfully.',
        ], 200);
    }

    public function options()
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can manage assignments.'], 403);
        }

        $sectorId = (int) request('sectorId');
        if ($sectorId < 1) {
            return response()->json([
                'message' => 'Select a sector to load supervisor options.',
                'data' => [],
            ], 200);
        }

        $latestFacilityIds = EmployeeFacility::query()
            ->where('status', 'approved')
            ->selectRaw('MAX(id) as id')
            ->groupBy('employeeId');

        $assignedSubordinateIds = AttendanceSupervisorAssignment::query()
            ->active()
            ->where('sectorId', $sectorId)
            ->pluck('subordinateEmployeeId')
            ->map(fn ($value) => (int) $value)
            ->filter(fn ($value) => $value > 0)
            ->values();

        $assignedSubordinateIdSet = $assignedSubordinateIds->flip();

        $rows = EmployeeFacility::query()
            ->with(['employee:id,emp_id,first_name,last_name,status', 'sector:id,name'])
            ->whereIn('id', $latestFacilityIds)
            ->where('sectorId', $sectorId)
            ->orderBy('employeeId')
            ->get()
            ->filter(function (EmployeeFacility $facility) {
                return $facility->employee && strtolower((string) $facility->employee->status) === 'approved';
            })
            ->values()
            ->map(function (EmployeeFacility $facility) use ($assignedSubordinateIdSet) {
                $employeeId = (int) ($facility->employee?->id ?? 0);

                return [
                    'employeeId' => $employeeId,
                    'emp_id' => $facility->employee?->emp_id,
                    'name' => trim(($facility->employee?->first_name ?? '') . ' ' . ($facility->employee?->last_name ?? '')),
                    'hasActiveLeader' => $assignedSubordinateIdSet->has($employeeId),
                    'sector' => [
                        'id' => $facility->sector?->id,
                        'name' => $facility->sector?->name,
                    ],
                ];
            });

        return response()->json([
            'message' => 'Attendance supervisor options fetched successfully.',
            'data' => $rows,
            'meta' => [
                'assignedSubordinateEmployeeIds' => $assignedSubordinateIds->all(),
            ],
        ], 200);
    }

    private function transform(AttendanceSupervisorAssignment $row): array
    {
        return [
            'id' => $row->id,
            'status' => $row->status,
            'effectiveFrom' => $row->effectiveFrom?->format('Y-m-d'),
            'effectiveTo' => $row->effectiveTo?->format('Y-m-d'),
            'note' => $row->note,
            'sector' => [
                'id' => $row->sector?->id,
                'name' => $row->sector?->name,
            ],
            'leader' => [
                'id' => $row->leaderEmployee?->id,
                'emp_id' => $row->leaderEmployee?->emp_id,
                'name' => trim(($row->leaderEmployee?->first_name ?? '') . ' ' . ($row->leaderEmployee?->last_name ?? '')),
            ],
            'subordinate' => [
                'id' => $row->subordinateEmployee?->id,
                'emp_id' => $row->subordinateEmployee?->emp_id,
                'name' => trim(($row->subordinateEmployee?->first_name ?? '') . ' ' . ($row->subordinateEmployee?->last_name ?? '')),
            ],
            'createdBy' => $row->createdBy?->name,
            'createdAt' => $row->created_at?->format('Y-m-d H:i:s'),
        ];
    }

    private function ensureEmployeeExists(int $employeeId): void
    {
        $exists = Employee::query()
            ->where('id', $employeeId)
            ->whereIn('status', ['approved', 'Approved'])
            ->exists();

        abort_unless($exists, 422, 'Employee not found or not approved.');
    }

    private function ensureEmployeeAssignedToSector(int $employeeId, int $sectorId): void
    {
        $facility = EmployeeFacility::query()
            ->where('employeeId', $employeeId)
            ->where('status', 'approved')
            ->latest('id')
            ->first();

        abort_unless($facility && (int) $facility->sectorId === $sectorId, 422, 'Selected employee is not currently assigned to the chosen sector.');
    }
}