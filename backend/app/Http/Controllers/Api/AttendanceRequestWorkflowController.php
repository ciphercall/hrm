<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewAttendanceRequest;
use App\Models\User;
use App\Services\AttendanceDeviceRegistryService;
use App\Services\AttendanceRequestWorkflowService;
use Illuminate\Http\Request;

class AttendanceRequestWorkflowController extends Controller
{
    public function __construct(
        private AttendanceRequestWorkflowService $workflowService,
        private AttendanceDeviceRegistryService $deviceRegistryService
    )
    {
    }

    public function index(Request $request)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        $query = $this->workflowService->baseQuery()->latest('id');

        if ($request->filled('employeeId')) {
            $query->where('employeeId', (int) $request->employeeId);
        }

        if ($request->filled('status')) {
            $query->where('status', strtolower((string) $request->status));
        }

        if ($request->filled('deviceType')) {
            $query->where('deviceType', strtolower((string) $request->deviceType));
        }

        if ($request->filled('from') && $request->filled('to')) {
            $query->whereBetween('attDate', [$request->from, $request->to]);
        } elseif ($request->filled('attDate')) {
            $query->whereDate('attDate', $request->attDate);
        }

        if (! $this->workflowService->isHrApprover($user)) {
            $visibleEmployeeIds = $this->workflowService->visibleEmployeeIdsFor($user);
            if ($visibleEmployeeIds->isEmpty()) {
                return response()->json([
                    'message' => 'Attendance requests fetched successfully.',
                    'data' => [],
                    'meta' => [
                        'total' => 0,
                        'current_page' => 1,
                        'last_page' => 1,
                        'per_page' => 0,
                    ],
                ], 200);
            }

            $query->whereIn('employeeId', $visibleEmployeeIds->all());
        }

        $rows = $query->paginate((int) ($request->limit ?? 25));

        return response()->json([
            'message' => 'Attendance requests fetched successfully.',
            'data' => collect($rows->items())->map(fn (NewAttendanceRequest $row) => $this->transform($row, $user))->values(),
            'meta' => [
                'total' => $rows->total(),
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
                'per_page' => $rows->perPage(),
            ],
        ], 200);
    }

    public function show(int $id)
    {
        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        $row = $this->workflowService->baseQuery()->findOrFail($id);
        $this->ensureVisible($row, $user);

        return response()->json([
            'message' => 'Attendance request fetched successfully.',
            'data' => $this->transform($row, $user),
        ], 200);
    }

    public function supervisorDecision(Request $request, int $id)
    {
        $request->validate([
            'decision' => 'required|string|in:approved,rejected',
            'remarks' => 'nullable|string|max:500',
        ]);

        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        $row = $this->workflowService->baseQuery()->findOrFail($id);

        if ((int) $user->employeeId !== (int) $row->supervisorEmployeeId) {
            return response()->json(['message' => 'Only the assigned team leader can act on this request.'], 403);
        }

        if (strtolower((string) $row->status) !== 'pending' || strtolower((string) $row->supervisorStatus) !== 'pending') {
            return response()->json(['message' => 'This request is not awaiting a team leader decision.'], 422);
        }

        $row = $this->workflowService->applySupervisorDecision(
            $row,
            $user,
            (string) $request->decision,
            $request->remarks
        );

        return response()->json([
            'message' => 'Team leader decision saved successfully.',
            'data' => $this->transform($row, $user),
        ], 200);
    }

    public function hrDecision(Request $request, int $id)
    {
        $request->validate([
            'decision' => 'required|string|in:approved,rejected',
            'remarks' => 'nullable|string|max:500',
        ]);

        $user = User::with('roles2.permissions')->findOrFail(auth()->id());
        if (! $this->workflowService->isHrApprover($user)) {
            return response()->json(['message' => 'Only HR or super admin can act on this request.'], 403);
        }

        $row = $this->workflowService->baseQuery()->findOrFail($id);
        if (strtolower((string) $row->status) !== 'pending') {
            return response()->json(['message' => 'This request is not awaiting HR decision.'], 422);
        }

        if (
            ! in_array(strtolower((string) $row->supervisorStatus), ['approved', 'skipped'], true) &&
            (int) $row->supervisorEmployeeId > 0
        ) {
            return response()->json(['message' => 'Team leader approval is required before HR can act.'], 422);
        }

        if (strtolower((string) $request->decision) === 'approved') {
            $this->deviceRegistryService->assertAttendanceRequestApprovalAllowed($row);
        }

        $row = $this->workflowService->applyHrDecision(
            $row,
            $user,
            (string) $request->decision,
            $request->remarks
        );

        return response()->json([
            'message' => 'HR decision saved successfully.',
            'data' => $this->transform($row, $user),
        ], 200);
    }

    private function ensureVisible(NewAttendanceRequest $row, User $user): void
    {
        if ($this->workflowService->isHrApprover($user)) {
            return;
        }

        $visibleEmployeeIds = $this->workflowService->visibleEmployeeIdsFor($user);
        abort_unless($visibleEmployeeIds->contains((int) $row->employeeId), 403, 'You are not allowed to view this request.');
    }

    private function transform(NewAttendanceRequest $row, User $user): array
    {
        $isHrApprover = $this->workflowService->isHrApprover($user);
        $isAssignedLeader = (int) ($user->employeeId ?? 0) === (int) ($row->supervisorEmployeeId ?? 0);
        $deviceApprovalState = $this->deviceRegistryService->deviceApprovalStateForAttendanceRequest($row);

        return [
            'id' => $row->id,
            'employee' => [
                'id' => $row->employee?->id,
                'emp_id' => $row->employee?->emp_id,
                'name' => trim(($row->employee?->first_name ?? '') . ' ' . ($row->employee?->last_name ?? '')),
                'designation' => $row->employee?->facility?->designation?->name,
                'department' => $row->employee?->facility?->department?->name,
            ],
            'sector' => $row->sectorId
                ? [
                    'id' => (int) $row->sectorId,
                    'name' => $row->sector?->name ?? $row->employee?->facility?->sector?->name,
                ]
                : null,
            'attDate' => $row->attDate?->format('Y-m-d'),
            'requestType' => $row->requestType,
            'deviceType' => $row->deviceType,
            'deviceIdentifier' => $row->deviceIdentifier,
            'requestedInTime' => $row->requestedInTime?->format('Y-m-d H:i:s'),
            'requestedInDeviceType' => $row->requestedInDeviceType,
            'requestedInDeviceIdentifier' => $row->requestedInDeviceIdentifier,
            'requestedInBiometricMethod' => $row->requestedInBiometricMethod,
            'requestedOutTime' => $row->requestedOutTime?->format('Y-m-d H:i:s'),
            'requestedOutDeviceType' => $row->requestedOutDeviceType,
            'requestedOutDeviceIdentifier' => $row->requestedOutDeviceIdentifier,
            'requestedOutBiometricMethod' => $row->requestedOutBiometricMethod,
            'address' => $row->address,
            'lat' => $row->lat,
            'lng' => $row->lng,
            'reason' => $row->reason,
            'lateMinutes' => $row->lateMinutes !== null ? (int) $row->lateMinutes : null,
            'outsideWindow' => (bool) $row->outsideWindow,
            'timeSource' => $row->timeSource,
            'gpsAccuracyMeters' => $row->gpsAccuracyMeters !== null ? (float) $row->gpsAccuracyMeters : null,
            'integrityFlags' => $row->integrityFlags,
            'status' => $row->status,
            'workflowStage' => $this->workflowService->workflowStageLabel($row),
            'supervisorStatus' => $row->supervisorStatus,
            'supervisorRemarks' => $row->supervisorRemarks,
            'supervisorActionAt' => $row->supervisorActionAt?->format('Y-m-d H:i:s'),
            'supervisor' => $row->supervisorEmployee ? [
                'id' => $row->supervisorEmployee->id,
                'emp_id' => $row->supervisorEmployee->emp_id,
                'name' => trim(($row->supervisorEmployee->first_name ?? '') . ' ' . ($row->supervisorEmployee->last_name ?? '')),
            ] : null,
            'hrStatus' => $row->hrStatus,
            'hrRemarks' => $row->hrRemarks,
            'hrActionAt' => $row->hrActionAt?->format('Y-m-d H:i:s'),
            'deviceApproval' => $deviceApprovalState,
            'canSupervisorAct' => $isAssignedLeader && strtolower((string) $row->status) === 'pending' && strtolower((string) $row->supervisorStatus) === 'pending',
            'canHrApprove' => $isHrApprover
                && strtolower((string) $row->status) === 'pending'
                && in_array(strtolower((string) $row->supervisorStatus), ['approved', 'skipped'], true)
                && $deviceApprovalState['eligible'],
            'canHrReject' => $isHrApprover
                && strtolower((string) $row->status) === 'pending'
                && in_array(strtolower((string) $row->supervisorStatus), ['approved', 'skipped'], true),
            'createdAt' => $row->created_at?->format('Y-m-d H:i:s'),
            'updatedAt' => $row->updated_at?->format('Y-m-d H:i:s'),
        ];
    }
}