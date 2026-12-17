<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\EmployeeFacility;
use App\Models\Sector;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\Employee;
use Illuminate\Support\Facades\Schema;
use Carbon\CarbonPeriod;
use App\Models\Holiday;
class AttendanceService {
  public function validatePreviousDate($sectorId, $shiftId, $attDate) {
    // when a sector does not have any attendance record
    $lastRecord = Attendance::query()
      ->where('sectorId', $sectorId)
      ->where('shiftId', $shiftId)
      ->where('status', 'approved')
      ->latest()
      ->first();

    if (!$lastRecord) {
      return true; // allow
    }

    // when a sector has at least one attendance record
    // $lastRecordDate = Carbon::parse($lastRecord?->date);
    $lastRecordDate = Carbon::parse($lastRecord ? $lastRecord->date : null);

    // attDate is only valid when attDate == lastRecord.date + 1 day

    return $lastRecordDate->addDays(1)->format('Y-m-d') == Carbon::parse($attDate)->format('Y-m-d');
  }

  public function defaultAttendanceDate($sectorId, $shiftId) {
    $lastRecord = Attendance::query()
      ->where('sectorId', $sectorId)
      ->where('shiftId', $shiftId)
      ->where('status', 'approved')
      ->latest()
      ->first();

    if(!$lastRecord) {
      return now()->format('Y-m-d');
    }

    $res = Carbon::parse($lastRecord->date)->addDay()->format('Y-m-d');
    return $res;
  }

  public function adjustLeaveCount($date, $sectorId) {
    $date = Carbon::parse($date)->format('Y-m-d');
    $lastDayOfMonth = Carbon::parse($date)->lastOfMonth()->format('Y-m-d');
    if($date != $lastDayOfMonth) return;

    // if date is last date then proceed
    $facilities = EmployeeFacility::with(['designation'])
      ->where('isFromFarm', 1)
      ->where('sectorId', $sectorId)
      ->where('status', 'approved')
      ->get();

    foreach ($facilities as $fac) {
      $leaveCount = $fac->designation ? $fac->designation->leaveCount : 0;

      $fac->tLeave += $leaveCount ? $leaveCount : 0;
      $fac->save();
    }
  }

//employee count
public function getAttendanceSummary($startDate, $endDate, $employeeId = null)
{
    // Initialize an empty array to hold the results
    $summary = [];

    // Check if employeeId is provided
    if (!$employeeId) {
        return $summary;  // Return empty array if employeeId is not provided
    }

    // Convert start and end dates to Carbon instances for comparison
    $startDate = Carbon::parse($startDate)->format('Y-m-d');
    $endDate = Carbon::parse($endDate)->format('Y-m-d');

    // Query the Attendance model within the date range
    $query = Attendance::query()->whereBetween('date', [$startDate, $endDate]);

    // Retrieve all relevant records
    $attendances = $query->get();

    // Loop through each attendance record
    foreach ($attendances as $attendanceRecord) {
        $attendanceData = json_decode($attendanceRecord->attendance, true);

        // Check if $attendanceData is an array, otherwise skip processing
        if (!is_array($attendanceData)) {
            continue;
        }

        $recordDate = $attendanceRecord->date;
        $sectorId = $attendanceRecord->sectorId;
        $sector = Sector::find($sectorId);

        foreach ($attendanceData as $attendance) {
            if (!isset($attendance['employeeId']) || $attendance['employeeId'] !== $employeeId) {
                continue;
            }

            $empId = $attendance['employeeId'];

            if (!isset($summary[$empId])) {
                $summary[$empId] = [
                    'employeeName' => $attendance['empName'],
                    'totalPresent' => 0,
                    'totalHolidays' => 0,
                    'totalPaidLeaves' => 0,
                    'totalUnpaidLeaves' => 0,
                    'totalAbsent' => 0,
                    'attendanceRecords' => []
                ];
            }

            $summary[$empId]['attendanceRecords'][] = [
                'date' => $recordDate,
                'sectorId' => $sectorId,
                'sectorName' => $sector ? $sector->name : 'Unknown',
                'attendanceType' => $attendance['attendanceType']
            ];

            switch ($attendance['attendanceType']) {
                case 'Present':
                    $summary[$empId]['totalPresent']++;
                    break;
                case 'Holiday':
                    $summary[$empId]['totalHolidays']++;
                    break;
                case 'Absent':
                    $summary[$empId]['totalAbsent']++;
                    break;
                case 'Leave':
                    if (isset($attendance['leaveTypeId'])) {
                        if ($attendance['leaveTypeId'] === null || in_array($attendance['leaveTypeId'], [2, 3])) {
                            $summary[$empId]['totalPaidLeaves']++;
                        } elseif ($attendance['leaveTypeId'] == 1) {
                            $summary[$empId]['totalUnpaidLeaves']++;
                        }
                    }
                    break;
            }
        }
    }


    return $summary;
}


// /////////////////////////////////////////////////////////////////////////////////
public function getTotalAttendanceSummary($startDate, $endDate, array $opt = [])
    {
        $startDate = Carbon::parse($startDate)->format('Y-m-d');
        $endDate   = Carbon::parse($endDate)->format('Y-m-d');

        $page   = max(1, (int)($opt['page'] ?? 1));
        $limit  = max(1, (int)($opt['limit'] ?? 50));
        $search = $opt['search'] ?? null;

        // ✅ employee selection filters (running/current facility based)
        $sectorId      = $opt['sector_id'] ?? null;
        $departmentId  = $opt['department_id'] ?? null;
        $designationId = $opt['designation_id'] ?? null;
        $facilityType  = $opt['facility_type'] ?? null;

        $includeRecords     = (bool)($opt['include_records'] ?? false);
        $weekendDays        = $this->parseWeekendDays($opt['weekend_days'] ?? '5,6');
        $countUnpaidInSpent = (bool)($opt['count_unpaid_in_spent'] ?? false);

        // ✅ attendance counting scope
        $attendanceScope = $opt['attendance_scope'] ?? 'all'; // all|only_searched_sector

        // ✅ Absent Deduction
        // 0 হলে calculation হবে না
        $absentDeduction = max(0, (int)($opt['absent_deduction'] ?? 0));

        // --------- meta days ----------
        $year          = Carbon::parse($startDate)->year;
        $totalYearDays = Carbon::create($year, 1, 1)->daysInYear;
        $totalRangeDays = Carbon::parse($startDate)->diffInDays(Carbon::parse($endDate)) + 1;

        /**
         * =========================================================
         * 1) Employee list based on RUNNING (latest) approved facility
         * =========================================================
         */
        $facQ = EmployeeFacility::query()
            ->whereIn('id', function ($q) {
                $q->from('employee_facilities')
                  ->selectRaw('MAX(id)')
                  ->where('status', 'approved')
                  ->groupBy('employeeId');
            })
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

        $facilityRows = (clone $facQ)
            ->skip(($page - 1) * $limit)
            ->take($limit)
            ->get();

        if ($facilityRows->isEmpty()) {
            return [
                'meta' => [
                    'start_date' => $startDate,
                    'end_date' => $endDate,

                    'total_year_days' => $totalYearDays,
                    'total_days_in_range' => $totalRangeDays,
                    'weekend_days_iso' => $weekendDays,

                    'holiday_days_in_range' => 0,
                    'global_holiday_days_in_range' => 0,
                    'weekend_days_in_range' => 0,
                    'working_days_in_range' => 0,

                    'page' => $page,
                    'limit' => $limit,
                    'total_employees' => $totalEmployees,
                    'returned' => 0,

                    'sector_id' => $sectorId,
                    'department_id' => $departmentId,
                    'designation_id' => $designationId,
                    'facility_type' => $facilityType,
                    'search' => $search,

                    'count_unpaid_in_spent' => $countUnpaidInSpent,
                    'attendance_scope' => $attendanceScope,
                    'absent_deduction' => $absentDeduction,
                ],
                'data' => [],
            ];
        }

        // employee ids + info map
        $employeeIds = [];
        $empInfoMap  = [];

        foreach ($facilityRows as $f) {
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

            $joinDate = $f->jDate ?? $f->fDate;

            $empInfoMap[$eid] = [
                'facilityId' => (int)$f->id,//new add

                'employeeDbId' => $eid,
                'employeeIdString' => $empIdString,
                'employeeName' => $empName,

                // 'runningSectorId' => (int)($f->sectorId ?? 0),
                'runningSectorId' => (int)($f->sector?->id ?? ($f->sectorId ?? 0)),
                'runningSectorName' => $f->sector?->name,

                'runningDepartmentId' => (int)($f->department?->id ?? ($f->departmentId ?? 0)),
                'runningDepartmentName' => $f->department?->name,

                'runningDesignationId' => $f->designation?->id,
                'runningDesignationName' => $f->designation?->name,

                'runningFacilityType' => $f->designation?->facilityType,

                'joiningDate' => $joinDate,

                // ✅ show only (not used for earned calc)
                'tLeave' => (float)($f->tLeave ?? 0),

                // ✅ fallback salary source
                'sGross' => $f->sGross !== null ? (float)$f->sGross : 0,
            ];
        }

        $employeeIds = array_values(array_unique($employeeIds));
        //new add inc
        $incSvc = app(\App\Services\IncrementSalaryService::class);

        $incrementMap = $incSvc->getIncrementSalaryMap(
            $employeeIds,
            $startDate,
            $endDate
        );

        //new add inc e
        $employeeSet = array_fill_keys($employeeIds, true);
        $leaveQtyMap = $this->getLeaveQtyMapFromLeaves($employeeIds, $startDate, $endDate);

        /**
         * =========================================================
         * 2) Working days calc (range wise)
         * =========================================================
         */
        $weekendCount = $this->countWeekendDaysInRange($startDate, $endDate, $weekendDays);

        // ✅ meta holiday count: searched department (optional)
        $holidayDates = $this->getHolidayDatesInRange($startDate, $endDate, $departmentId ? (int)$departmentId : null);
        $holidayCount = count($holidayDates);

        // ✅ global holidays: depHoliday != 6 (আগের rule + নতুন rule এ দরকার)
        $globalHolidayDates = $this->getGlobalHolidayDatesInRange($startDate, $endDate);
        $globalHolidaySet   = array_fill_keys($globalHolidayDates, true);
        $globalHolidayCount = count($globalHolidayDates);

        $workingDays = max(0, $totalRangeDays - $weekendCount - $holidayCount);

        /**
         * =========================================================
         * 3) Eid events (bonus leave only dept 6)
         * =========================================================
         */
        $eidEvents = $this->getEidEventsInRange($startDate, $endDate, 6);

        /**
         * =========================================================
         * 3.5) Dept holiday sets (per employee dept) for duty-on-holiday detection
         * =========================================================
         */
        $deptIdsInPage = [];
        foreach ($empInfoMap as $info) {
            $d = (int)($info['runningDepartmentId'] ?? 0);
            if ($d > 0) $deptIdsInPage[$d] = true;
        }
        $deptIdsInPage = array_keys($deptIdsInPage);
        $deptHolidaySets = $this->getHolidayDateSetsByDepartments($startDate, $endDate, $deptIdsInPage);
        // format: [depHoliday => ['2025-03-29'=>true, ...], ...]

        /**
         * =========================================================
         * 4) Attendance rows
         * =========================================================
         */
        $attQ = Attendance::query()
            ->whereBetween('date', [$startDate, $endDate])
            ->where('status', 'approved');

        if ($attendanceScope === 'only_searched_sector' && $sectorId) {
            $attQ->where('sectorId', $sectorId);
        }

        $attendances = $attQ
            ->orderBy('date', 'asc')
            ->get(['date', 'sectorId', 'attendance']);

        // sector map only if include_records
        $sectorMap = [];
        if ($includeRecords) {
            $sectorIds = $attendances->pluck('sectorId')->filter()->unique()->values()->all();
            $sectorMap = !empty($sectorIds)
                ? Sector::whereIn('id', $sectorIds)->pluck('name', 'id')->toArray()
                : [];
        }

        /**
         * =========================================================
         * 5) Init summary
         * =========================================================
         */
        $summary = [];
        foreach ($employeeIds as $eid) {
            $info = $empInfoMap[$eid] ?? [];

             //new add
            // $inc = $incrementMap[$eid] ?? null;
            $inc = $incrementMap[$eid] ?? [];
            //new add

            $joiningDate = $info['joiningDate'] ?? null;
            $deptId      = (int)($info['runningDepartmentId'] ?? 0);
            $secId       = (int)($info['runningSectorId'] ?? 0);
            $ftype       = (string)($info['runningFacilityType'] ?? '');

            //new add
            $currentGross = (float)($info['sGross'] ?? 0);

            $beforeIncSalary = (array_key_exists('beforeIncSalary', $inc) && $inc['beforeIncSalary'] !== null)
                ? (float)$inc['beforeIncSalary']
                : $currentGross;

            $afterIncSalary = (array_key_exists('afterIncSalary', $inc) && $inc['afterIncSalary'] !== null)
                ? (float)$inc['afterIncSalary']
                : $currentGross;

            //new add

            // ✅ earned leave calculation includes NEW probation rule (sector 1 officer)
            $totalEarnedLeave = $this->calcEarnedLeaveForRange(
                $ftype,
                $deptId,
                $secId,
                $joiningDate,
                $startDate,
                $endDate,
                $eidEvents
            );
            $lt = $leaveQtyMap[$eid] ?? ['totalQty' => 0, 'paidQty' => 0, 'unpaidQty' => 0];
            $summary[$eid] = [
                'facilityId' => (int)($info['facilityId'] ?? 0), // new add
                // 'beforeIncSalary' => $inc['beforeIncSalary'] ?? null,
                // 'afterIncSalary'  => $inc['afterIncSalary'] ?? null,
                'beforeIncSalary' => $beforeIncSalary,
                'afterIncSalary'  => $afterIncSalary,
                // new add
                'incrementDate'   => $inc['incrementDate'] ?? null,

                'employeeDbId'     => $info['employeeDbId'] ?? $eid,
                'employeeIdString' => $info['employeeIdString'] ?? null,
                'employeeName'     => $info['employeeName'] ?? 'Unknown',

                // running/current info
                'runningSectorId'       => $info['runningSectorId'] ?? null,
                'runningSectorName'     => $info['runningSectorName'] ?? null,
                'runningDepartmentId'   => $info['runningDepartmentId'] ?? null,
                'runningDepartmentName' => $info['runningDepartmentName'] ?? null,
                'runningDesignationId'  => $info['runningDesignationId'] ?? null,
                'runningDesignationName'=> $info['runningDesignationName'] ?? null,
                'runningFacilityType'   => $info['runningFacilityType'] ?? null,

                'joiningDate' => $joiningDate,

                // view only
                'tLeave' => (float)($info['tLeave'] ?? 0),

                'totalEarnedLeave'   => (float)$totalEarnedLeave,
                'totalExpendedLeave' => 0,
                'totalAvailableLeave'=> 0,

                // ✅ Absent Deduction info
                'earnedBeforeAbsentDeduction' => 0,
                'absentDeductionLeave'        => 0,

                // ✅ duty-on-holiday bonus
                'holidayDutyPresent' => 0,
                'extraDutyLeave'     => 0,

                // attendance totals
                'totalPresent'      => 0,
                'totalAbsent'       => 0,
                'totalHolidays'     => 0,
                'totalPaidLeaves'   => 0,
                'totalUnpaidLeaves' => 0,
                'totalLeaves'       => 0,
                'extraDutyDateSet' => [],   // associative set
                'extraDutyDates'   => [],
                'totalLeaveTableinfo' => [
                    'totalQty'  => (float)$lt['totalQty'],
                    'paidQty'   => (float)$lt['paidQty'],
                    'unpaidQty' => (float)$lt['unpaidQty'],
                ],

                'attendanceRecords' => [],
            ];
        }

        /**
         * =========================================================
         * 6) Parse attendance JSON and aggregate counts
         * =========================================================
         */
        foreach ($attendances as $row) {
            $arr = json_decode($row->attendance, true);
            if (!is_array($arr)) continue;

            $date = Carbon::parse((string)$row->date)->format('Y-m-d');
            $sId  = (int)($row->sectorId ?? 0);
            $sName = $includeRecords ? ($sectorMap[$sId] ?? 'Unknown') : null;

            foreach ($arr as $a) {
                $eid = isset($a['employeeId']) ? (int)$a['employeeId'] : 0;
                if ($eid === 0 || !isset($employeeSet[$eid])) continue;

                $type = $a['attendanceType'] ?? '';
                $type = ucfirst(strtolower(trim($type)));

                if ($includeRecords) {
                    $summary[$eid]['attendanceRecords'][] = [
                        'date' => $date,
                        'sectorId' => (string)$sId,
                        'sectorName' => $sName,
                        'attendanceType' => $type,
                    ];
                }

                if ($type === 'Present') {
                    logger()->info('EMP29 present row', [
                        'date' => $date,
                        'row_sector' => $sId,
                        'attendance_item' => $a,
                    ]);
                    $summary[$eid]['totalPresent']++;

                    $empDept = (int)($summary[$eid]['runningDepartmentId'] ?? 0);
                    $empSec  = (int)($summary[$eid]['runningSectorId'] ?? 0);
                    $empFT   = strtolower((string)($summary[$eid]['runningFacilityType'] ?? ''));

                    // Applicable holiday set for the employee:
                    $isDeptHoliday = isset($deptHolidaySets[$empDept]) && isset($deptHolidaySets[$empDept][$date]);
                    $isGlobalHoliday = isset($globalHolidaySet[$date]);

                    $isAnyApplicableHoliday = $isDeptHoliday || $isGlobalHoliday;
                    $addExtraDutyOnce = function ($eid, $date) use (&$summary) {
                        if (!isset($summary[$eid]['extraDutyDateSet'][$date])) {
                            $summary[$eid]['extraDutyDateSet'][$date] = true;
                            $summary[$eid]['extraDutyDates'][] = $date;
                            $summary[$eid]['extraDutyLeave']++;
                            $summary[$eid]['holidayDutyPresent']++;
                        }
                    };

                    /**
                     * ✅ Rule-1 (আগেরটা): dept != 6 AND Officer AND present on global holiday => +1
                     */
                    // if ($empDept !== 6 && $empFT === 'officer' && $isGlobalHoliday) {
                    //     $summary[$eid]['holidayDutyPresent']++;
                    //     $summary[$eid]['extraDutyLeave']++;
                    // }
                    if ($empDept !== 6 && $empFT === 'officer' && $isGlobalHoliday) {
                        $addExtraDutyOnce($eid, $date);
                    }

                    if ($empSec === 1 && $empFT === 'officer' && $isAnyApplicableHoliday) {
                        $addExtraDutyOnce($eid, $date);
                    }

                    /**
                     * ✅ Rule-2 (NEW): sectorId = 1 AND Officer
                     * - probation থাকলেও holiday তে duty করলে comp leave (+1) যোগ হবে
                     * - "হলিডে পার্কের লিভ" => annual 7 leave এর সাথে যোগ হবে (Step-7 এ)
                     */
                    // if ($empSec === 1 && $empFT === 'officer' && $isAnyApplicableHoliday) {
                    //     $summary[$eid]['holidayDutyPresent']++;
                    //     $summary[$eid]['extraDutyLeave']++;
                    // }

                } elseif ($type === 'Absent') {
                    $summary[$eid]['totalAbsent']++;

                } elseif ($type === 'Holiday') {
                    $summary[$eid]['totalHolidays']++;

                } elseif ($type === 'Leave') {
                    $lt = $a['leaveTypeId'] ?? null;

                    if ($lt === null || $lt === '' || in_array((int)$lt, [2, 3], true)) {
                        $summary[$eid]['totalPaidLeaves']++;
                    } elseif ((int)$lt === 1) {
                        $summary[$eid]['totalUnpaidLeaves']++;
                    } else {
                        $summary[$eid]['totalPaidLeaves']++;
                    }
                }
            }
        }

        /**
         * =========================================================
         * 7) Compute leaves spent/available
         * =========================================================
         */
    //pre
        // foreach ($summary as $eid => &$r) {
        //     $r['totalEarnedLeave'] = (float)$r['totalEarnedLeave'] + (int)($r['extraDutyLeave'] ?? 0);

        //     $r['totalLeaves'] = (int)$r['totalPaidLeaves'] + (int)$r['totalUnpaidLeaves'];

        //     $spent = (int)$r['totalPaidLeaves'];
        //     if ($countUnpaidInSpent) {
        //         $spent += (int)$r['totalUnpaidLeaves'];
        //     }

        //     $r['totalExpendedLeave'] = $spent;
        //     $r['totalAvailableLeave'] = max(0, (float)$r['totalEarnedLeave'] - (float)$spent);
        // }
        // unset($r);
    //pre
        foreach ($summary as $eid => &$r) {
            // ✅ Earned আগের মতো থাকবে = base earned + extra duty leave
            $earnedLeave =
                (float)$r['totalEarnedLeave'] + (int)($r['extraDutyLeave'] ?? 0);

            // ✅ default Ab D = 0
            $absentDeductionLeave = 0;

            // ✅ user input দিলে only তখন Ab D calculation হবে
            if ($absentDeduction > 0) {
                $totalAbsent = max(0, (int)($r['totalAbsent'] ?? 0));

                // example:
                // input 3, absent 3  => 1
                // input 7, absent 21 => 3
                $absentDeductionLeave = (int) floor($totalAbsent / $absentDeduction);
            }

            // ✅ Earned থেকে Ab D minus হবে না
            $r['earnedBeforeAbsentDeduction'] = $earnedLeave;
            $r['absentDeductionLeave'] = $absentDeductionLeave;
            $r['totalEarnedLeave'] = $earnedLeave;

            $r['totalLeaves'] = (int)$r['totalPaidLeaves'] + (int)$r['totalUnpaidLeaves'];

            $spent = (int)$r['totalPaidLeaves'];
            if ($countUnpaidInSpent) {
                $spent += (int)$r['totalUnpaidLeaves'];
            }

            $r['totalExpendedLeave'] = $spent;

            // ✅ Available থেকে Ab D minus হবে
            $r['totalAvailableLeave'] = max(
                0,
                (float)$earnedLeave - (float)$spent - (float)$absentDeductionLeave
            );
        }
        unset($r);

        return [
            'meta' => [
                'start_date' => $startDate,
                'end_date' => $endDate,

                'total_year_days' => $totalYearDays,
                'total_days_in_range' => $totalRangeDays,
                'weekend_days_iso' => $weekendDays,

                'holiday_days_in_range' => $holidayCount,
                'global_holiday_days_in_range' => $globalHolidayCount,

                'weekend_days_in_range' => $weekendCount,
                'working_days_in_range' => $workingDays,

                'page' => $page,
                'limit' => $limit,
                'total_employees' => $totalEmployees,
                'returned' => count($employeeIds),

                'sector_id' => $sectorId,
                'department_id' => $departmentId,
                'designation_id' => $designationId,
                'facility_type' => $facilityType,
                'search' => $search,

                'count_unpaid_in_spent' => $countUnpaidInSpent,
                'attendance_scope' => $attendanceScope,
                'absent_deduction' => $absentDeduction,
            ],
            'data' => $summary,

        ];
    }

    // ========================= Earned Leave Policy =========================

    /**
     * totalEarnedLeave for the given range:
     *
     * A) SectorId=1 + Officer:
     *   - joiningDate থেকে 6 মাস probation: holiday ছাড়া কোন leave earned হবে না
     *   - probation শেষ হলে: 12 মাসে 7 leave (annual) => range অনুযায়ী prorated (months-based) [floor]
     *   - holiday duty leave (extraDutyLeave) Step-7 এ যোগ হবে
     *
     * B) Officer + dept 6 => 4 per month, join-month prorated
     * C) Worker/Supervisor => 3 per month, join-month prorated
     * D) Eid bonus: dept 6 only (Officer +2/event, Worker/Supervisor +1/event)
     */
    private function calcEarnedLeaveForRange(
        string $facilityType,
        int $departmentId,
        int $sectorId,
        ?string $joiningDate,
        string $startDate,
        string $endDate,
        array $eidEvents
    ): float
    {
        if (!$joiningDate) return 0;

        $ft   = strtolower(trim($facilityType));
        $join = Carbon::parse($joiningDate)->startOfDay();

        $rangeStart = Carbon::parse($startDate)->startOfDay();
        $rangeEnd   = Carbon::parse($endDate)->startOfDay();

        if ($join->gt($rangeEnd)) return 0;

        /**
         * ✅ NEW: Sector 1 + Officer probation rule
         */
        if ($sectorId === 1 && $ft === 'officer') {
            $probEnd = $join->copy()->addMonthsNoOverflow(6)->startOfDay();

            // eligible start = max(rangeStart, probationEnd)
            $eligibleStart = $probEnd->gt($rangeStart) ? $probEnd : $rangeStart;

            if ($eligibleStart->gt($rangeEnd)) {
                // probation এর ভেতরে => 0 earned annual leave
                return 0.0;
            }

            // monthsEligible between eligibleStart and rangeEnd (inclusive by month)
            $mStart = $eligibleStart->copy()->startOfMonth();
            $mEnd   = $rangeEnd->copy()->startOfMonth();

            $monthsEligible = 0;
            while ($mStart->lte($mEnd)) {
                $monthsEligible++;
                $mStart->addMonthNoOverflow();
            }

            // 12 months => 7 leave (prorated by months), conservative floor
            $earned = floor((7.0 * $monthsEligible) / 12.0);

            return (float)$earned;
        }

        /**
         * Existing monthly policies
         */
        $monthlyBase = 0;
        if ($ft === 'officer' && $departmentId === 6) {
            $monthlyBase = 4;
        } elseif (in_array($ft, ['worker', 'supervisor'], true)) {
            $monthlyBase = 3;
        } else {
            $monthlyBase = 0;
        }

        if ($monthlyBase <= 0) return 0;

        $total = 0.0;

        $mStart = $rangeStart->copy()->startOfMonth();
        $mEnd   = $rangeEnd->copy()->startOfMonth();

        while ($mStart->lte($mEnd)) {
            $y = $mStart->year;
            $m = $mStart->month;

            $monthEnd = $mStart->copy()->endOfMonth();
            if ($monthEnd->lt($join)) {
                $mStart->addMonthNoOverflow();
                continue;
            }

            // join month proration
            if ($join->year === $y && $join->month === $m) {
                $d = (int)$join->day;

                if ($ft === 'officer' && $departmentId === 6) {
                    if ($d >= 1 && $d <= 7) $total += 4;
                    elseif ($d >= 8 && $d <= 15) $total += 3;
                    elseif ($d >= 16 && $d <= 21) $total += 2;
                    else $total += 1;
                } elseif (in_array($ft, ['worker', 'supervisor'], true)) {
                    if ($d >= 1 && $d <= 5) $total += 3;
                    elseif ($d >= 6 && $d <= 15) $total += 2;
                    else $total += 1;
                } else {
                    $total += 0;
                }
            } else {
                $total += $monthlyBase;
            }

            $mStart->addMonthNoOverflow();
        }

        // Eid bonus (only dept 6)
        $bonusPerEvent = 0;
        if ($ft === 'officer') $bonusPerEvent = 2;
        if (in_array($ft, ['worker','supervisor'], true)) $bonusPerEvent = 1;

        if ($bonusPerEvent > 0 && !empty($eidEvents) && $departmentId === 6) {
            foreach ($eidEvents as $eidStart) {
                $eidStartDate = Carbon::parse($eidStart)->startOfDay();
                if ($join->lte($eidStartDate)) {
                    $total += $bonusPerEvent;
                }
            }
        }

        return (float)$total;
    }

    /**
     * Eid events: holidayName like 'EID%' within depHoliday=6
     * Returns distinct eid startDate list.
     */
    private function getEidEventsInRange(string $start, string $end, int $departmentId = 6): array
    {
        try {
            $rows = Holiday::query()
                ->where('status', 'approved')
                ->where('depHoliday', $departmentId)
                ->where('holidayName', 'like', 'EID%')
                ->where(function ($qq) use ($start, $end) {
                    $qq->whereBetween('startDate', [$start, $end])
                       ->orWhereBetween('endDate', [$start, $end])
                       ->orWhere(function ($q3) use ($start, $end) {
                           $q3->where('startDate', '<=', $start)->where('endDate', '>=', $end);
                       });
                })
                ->orderBy('startDate', 'asc')
                ->get(['startDate']);

            return $rows->pluck('startDate')
                ->filter()
                ->map(fn($d) => Carbon::parse($d)->format('Y-m-d'))
                ->unique()
                ->values()
                ->all();
        } catch (\Throwable $e) {
            return [];
        }
    }

    // ========================= Helpers =========================

    private function parseWeekendDays(string $csv): array
    {
        $items = array_filter(array_map('trim', explode(',', $csv)));
        $days = [];
        foreach ($items as $x) {
            $n = (int)$x;
            if ($n >= 1 && $n <= 7) $days[] = $n;
        }
        $days = array_values(array_unique($days));
        return !empty($days) ? $days : [5, 6];
    }

    private function countWeekendDaysInRange(string $start, string $end, array $weekendIsoDays): int
    {
        $period = CarbonPeriod::create($start, $end);
        $c = 0;
        foreach ($period as $d) {
            if (in_array($d->dayOfWeekIso, $weekendIsoDays, true)) $c++;
        }
        return $c;
    }

    /**
     * Meta holidays: depHoliday = departmentId (optional)
     */
    private function getHolidayDatesInRange(string $start, string $end, ?int $departmentId = null): array
    {
        $dates = [];

        try {
            $q = Holiday::query()
                ->where('status', 'approved')
                ->when($departmentId, fn($qq) => $qq->where('depHoliday', $departmentId))
                ->where(function ($qq) use ($start, $end) {
                    $qq->whereBetween('startDate', [$start, $end])
                       ->orWhereBetween('endDate', [$start, $end])
                       ->orWhere(function ($q3) use ($start, $end) {
                           $q3->where('startDate', '<=', $start)->where('endDate', '>=', $end);
                       });
                });

            $rows = $q->get(['startDate', 'endDate']);

            foreach ($rows as $r) {
                $s = $r->startDate ?? null;
                $e = $r->endDate ?? null;
                if (!$s) continue;

                $s = Carbon::parse($s)->format('Y-m-d');
                $e = $e ? Carbon::parse($e)->format('Y-m-d') : $s;

                $ps = Carbon::parse(max($s, $start))->format('Y-m-d');
                $pe = Carbon::parse(min($e, $end))->format('Y-m-d');

                foreach (CarbonPeriod::create($ps, $pe) as $d) {
                    $dates[$d->format('Y-m-d')] = true;
                }
            }

            return array_keys($dates);
        } catch (\Throwable $e) {
            return [];
        }
    }

    /**
     * Global holidays: depHoliday != 6
     */
    private function getGlobalHolidayDatesInRange(string $start, string $end): array
    {
        $dates = [];

        try {
            $rows = Holiday::query()
                ->where('status', 'approved')
                ->where('depHoliday', '!=', 6)
                ->where(function ($qq) use ($start, $end) {
                    $qq->whereBetween('startDate', [$start, $end])
                       ->orWhereBetween('endDate', [$start, $end])
                       ->orWhere(function ($q3) use ($start, $end) {
                           $q3->where('startDate', '<=', $start)->where('endDate', '>=', $end);
                       });
                })
                ->get(['startDate', 'endDate']);

            foreach ($rows as $r) {
                $s = $r->startDate ?? null;
                $e = $r->endDate ?? null;
                if (!$s) continue;

                $s = Carbon::parse($s)->format('Y-m-d');
                $e = $e ? Carbon::parse($e)->format('Y-m-d') : $s;

                $ps = Carbon::parse(max($s, $start))->format('Y-m-d');
                $pe = Carbon::parse(min($e, $end))->format('Y-m-d');

                foreach (CarbonPeriod::create($ps, $pe) as $d) {
                    $dates[$d->format('Y-m-d')] = true;
                }
            }

            return array_keys($dates);
        } catch (\Throwable $e) {
            return [];
        }
    }

    /**
     * Build holiday date sets by depHoliday for specific departments.
     * Return: [depHoliday => ['Y-m-d'=>true, ...], ...]
     */
    private function getHolidayDateSetsByDepartments(string $start, string $end, array $departmentIds): array
    {
        $map = [];

        if (empty($departmentIds)) return $map;

        try {
            $rows = Holiday::query()
                ->where('status', 'approved')
                ->whereIn('depHoliday', $departmentIds)
                ->where(function ($qq) use ($start, $end) {
                    $qq->whereBetween('startDate', [$start, $end])
                       ->orWhereBetween('endDate', [$start, $end])
                       ->orWhere(function ($q3) use ($start, $end) {
                           $q3->where('startDate', '<=', $start)->where('endDate', '>=', $end);
                       });
                })
                ->get(['depHoliday','startDate','endDate']);

            foreach ($rows as $r) {
                $dep = (int)($r->depHoliday ?? 0);
                if ($dep <= 0) continue;

                $s = $r->startDate ?? null;
                $e = $r->endDate ?? null;
                if (!$s) continue;

                $s = Carbon::parse($s)->format('Y-m-d');
                $e = $e ? Carbon::parse($e)->format('Y-m-d') : $s;

                $ps = Carbon::parse(max($s, $start))->format('Y-m-d');
                $pe = Carbon::parse(min($e, $end))->format('Y-m-d');

                if (!isset($map[$dep])) $map[$dep] = [];

                foreach (CarbonPeriod::create($ps, $pe) as $d) {
                    $map[$dep][$d->format('Y-m-d')] = true;
                }
            }

            return $map;
        } catch (\Throwable $e) {
            return [];
        }
    }
// .................................................................................................................


private function getLeaveQtyMapFromLeaves(array $employeeIds, string $startDate, string $endDate): array
{
    if (empty($employeeIds)) return [];

    // ✅ overlap day count (inclusive)
    // qty = max(0, datediff( least(endDate, rangeEnd), greatest(startDate, rangeStart) ) + 1)
    $overlap = "GREATEST(0, DATEDIFF(LEAST(endDate, ?), GREATEST(startDate, ?)) + 1)";

    $rows = DB::table('leaves')
        ->whereNull('deleted_at')
        ->where('status', 'approved')
        ->whereIn('employeeId', $employeeIds)
        ->whereDate('startDate', '<=', $endDate)   // overlap filter
        ->whereDate('endDate', '>=', $startDate)   // overlap filter
        ->groupBy('employeeId')
        ->selectRaw("
            employeeId,
            SUM($overlap) as totalQty,
            SUM(CASE WHEN leaveTypeId = 1 THEN $overlap ELSE 0 END) as unpaidQty,
            SUM(CASE WHEN leaveTypeId <> 1 THEN $overlap ELSE 0 END) as paidQty
        ", [
            $endDate, $startDate,   // totalQty overlap bind
            $endDate, $startDate,   // unpaid overlap bind
            $endDate, $startDate,   // paid overlap bind
        ])
        ->get();

    $map = [];
    foreach ($rows as $r) {
        $eid = (int)($r->employeeId ?? 0);
        if (!$eid) continue;

        $map[$eid] = [
            'totalQty'  => (float)($r->totalQty ?? 0),
            'paidQty'   => (float)($r->paidQty ?? 0),
            'unpaidQty' => (float)($r->unpaidQty ?? 0),
        ];
    }

    return $map;
}


}
