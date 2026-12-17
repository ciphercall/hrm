<?php

namespace App\Services;

use Carbon\Carbon;
use App\Models\Attendance;
use App\Models\EmployeeFacility;

class LeaveBalanceService
{
    public function getLeaveBalances($startDate, $endDate, array $opt = [])
    {
        $startDate = Carbon::parse($startDate)->format('Y-m-d');
        $endDate   = Carbon::parse($endDate)->format('Y-m-d');

        $page   = max(1, (int)($opt['page'] ?? 1));
        $limit  = max(1, (int)($opt['limit'] ?? 50));
        $search = $opt['search'] ?? null;

        $sectorId = $opt['sector_id'] ?? null;
        $departmentId = $opt['department_id'] ?? null;
        $designationId = $opt['designation_id'] ?? null;
        $facilityType = $opt['facility_type'] ?? null;

        // ========= 1) Approved employee list (EmployeeFacility base) =========
        $facQ = EmployeeFacility::query()
            ->where('status', 'approved')
            ->with([
                'employee:id,first_name,last_name,emp_id',
                'department:id,name',
                'sector:id,name',
                'designation:id,name,facilityType,leaveCount',
            ])
            ->when($sectorId, fn($q) => $q->where('sectorId', $sectorId))
            ->when($departmentId, fn($q) => $q->where('departmentId', $departmentId))
            ->when($designationId, fn($q) => $q->where('designationId', $designationId))
            ->when($facilityType, function ($q) use ($facilityType) {
                $ft = trim($facilityType);
                $q->whereHas('designation', fn($qq) => $qq->where('facilityType', $ft));
            })
            ->when($search, function ($q) use ($search) {
                $s = trim($search);
                $q->whereHas('employee', function ($qq) use ($s) {
                    $qq->where('first_name', 'like', "%{$s}%")
                       ->orWhere('last_name', 'like', "%{$s}%")
                       ->orWhere('emp_id', 'like', "%{$s}%");
                });
            })
            ->orderBy('employeeId', 'asc');

        $totalEmployees = (clone $facQ)->count();

        $facilities = (clone $facQ)
            ->skip(($page - 1) * $limit)
            ->take($limit)
            ->get();

        if ($facilities->isEmpty()) {
            return [
                'meta' => [
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'page' => $page,
                    'limit' => $limit,
                    'total_employees' => $totalEmployees,
                    'returned' => 0,
                    'sector_id' => $sectorId,
                    'department_id' => $departmentId,
                    'designation_id' => $designationId,
                    'facility_type' => $facilityType,
                    'search' => $search,
                ],
                'data' => [],
            ];
        }

        // ========= 2) Build employeeIds + initial output =========
        $employeeIds = [];
        $data = [];

        foreach ($facilities as $f) {
            $eid = (int)$f->employeeId;
            if (!$eid) continue;

            $employeeIds[] = $eid;

            $emp = $f->employee;
            $empIdString = $emp?->emp_id;

            $empName = 'Unknown';
            if ($emp) {
                $empName = trim(($emp->first_name ?? '') . ' ' . ($emp->last_name ?? ''));
                if ($empIdString) $empName .= " ({$empIdString})";
            }

            $data[$eid] = [
                'employeeDbId'     => $eid,
                'employeeIdString' => $empIdString,
                'employeeName'     => $empName,

                'departmentId'     => $f->department?->id,
                'departmentName'   => $f->department?->name,

                'sectorId'     => $f->sector?->id,
                'sectorName'   => $f->sector?->name,

                'designationId'    => $f->designation?->id,
                'designationName'  => $f->designation?->name,
                'facilityType'     => $f->designation?->facilityType,

                // ✅ current system field
                'tLeave'           => (float)($f->tLeave ?? 0),

                // will compute from attendance
                'takenPaidLeave'   => 0,
                'takenUnpaidLeave' => 0,

                // available
                'availableLeave'   => 0,
            ];
        }

        $employeeIds = array_values(array_unique($employeeIds));
        $employeeSet = array_fill_keys($employeeIds, true);

        // ========= 3) Attendance rows within date range =========
        $attendances = Attendance::query()
            ->whereBetween('date', [$startDate, $endDate])
            ->where('status', 'approved')
            ->orderBy('date', 'asc')
            ->get(['date', 'attendance']);

        // ========= 4) Parse JSON & count leave taken =========
        foreach ($attendances as $row) {
            $arr = json_decode($row->attendance, true);
            if (!is_array($arr)) continue;

            foreach ($arr as $a) {
                $eid = isset($a['employeeId']) ? (int)$a['employeeId'] : 0;
                if ($eid === 0 || !isset($employeeSet[$eid])) continue;

                $type = $a['attendanceType'] ?? '';
                $type = ucfirst(strtolower(trim($type)));

                if ($type !== 'Leave') continue;

                $lt = $a['leaveTypeId'] ?? null;

                // Paid: null/''/2/3 ; Unpaid: 1 (আপনার আগের লজিক)
                if ($lt === null || $lt === '' || in_array((int)$lt, [2, 3], true)) {
                    $data[$eid]['takenPaidLeave']++;
                } elseif ((int)$lt === 1) {
                    $data[$eid]['takenUnpaidLeave']++;
                } else {
                    $data[$eid]['takenPaidLeave']++;
                }
            }
        }

        // ========= 5) availableLeave calculate =========
        foreach ($data as $eid => &$r) {
            // ✅ default: unpaid leave balance থেকে কাটছি না
            $r['availableLeave'] = max(0, (float)$r['tLeave'] - (float)$r['takenPaidLeave']);

            // যদি আপনি চান unpaid-ও কাটবে:
            // $r['availableLeave'] = max(0, (float)$r['tLeave'] - ((float)$r['takenPaidLeave'] + (float)$r['takenUnpaidLeave']));
        }
        unset($r);

        return [
            'meta' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'page' => $page,
                'limit' => $limit,
                'total_employees' => $totalEmployees,
                'returned' => count($employeeIds),

                'sector_id' => $sectorId,
                'department_id' => $departmentId,
                'designation_id' => $designationId,
                'facility_type' => $facilityType,
                'search' => $search,
            ],
            'data' => $data,
        ];
    }
}