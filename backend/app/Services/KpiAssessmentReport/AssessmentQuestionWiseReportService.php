<?php

namespace App\Services\KpiAssessmentReport;

use App\Models\AssessmentResult;
use App\Models\EmployeeFacility;
use App\Models\KPIQuestion;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
class AssessmentQuestionWiseReportService
{
    /**
     * Main report generator
     */
    public function getReport(array $filters = [])
    {
        $reportType = strtolower(
            trim($filters['reportType'] ?? 'kpi')
        );

        // =========================================================
        // SERVICE BILL MINIMUM PERCENTAGE
        // =========================================================

        $serviceBillMinPercentage =
        isset($filters['serviceBillMinPercentage']) &&
        $filters['serviceBillMinPercentage'] !== ''
            ? (float) $filters['serviceBillMinPercentage']
            : 80;

        $serviceBillMinPercentage = max(
            0,
            min(100, $serviceBillMinPercentage)
        );

        $filters['serviceBillMinPercentage'] =
            $serviceBillMinPercentage;


            $query = AssessmentResult::query()
                ->with([
                    'sector',
                    'department',
                    'assesment.sector',
                    'assesment.department',
                    'createdBy',
                ]);

        /*
        |--------------------------------------------------------------------------
        | KPI / Performance filter
        |--------------------------------------------------------------------------
        */

        $allowedAssessmentFor = $reportType === 'performance'
            ? [
                'performance officer',
                'performance worker',
                'performance supervisor',
            ]
            : [
                'officer',
                'worker',
                'supervisor',
            ];

        $query->whereHas('assesment', function ($q) use ($allowedAssessmentFor) {
            $q->where(function ($subQuery) use ($allowedAssessmentFor) {
                foreach ($allowedAssessmentFor as $index => $type) {
                    if ($index === 0) {
                        $subQuery->whereRaw(
                            'LOWER(assessmentFor) = ?',
                            [$type]
                        );
                    } else {
                        $subQuery->orWhereRaw(
                            'LOWER(assessmentFor) = ?',
                            [$type]
                        );
                    }
                }
            });
        });

        /*
        |--------------------------------------------------------------------------
        | Filters
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['sectorId'])) {
            $query->where(
                'sectorId',
                $filters['sectorId']
            );
        }

        if (!empty($filters['departmentId'])) {
            $query->where(
                'departmentId',
                $filters['departmentId']
            );
        }

        if (!empty($filters['assessmentId'])) {
            $query->where(
                'assessmentId',
                $filters['assessmentId']
            );
        }

        if (!empty($filters['assessmentFor'])) {
            $assessmentFor = strtolower(
                trim($filters['assessmentFor'])
            );

            $query->whereHas(
                'assesment',
                function ($q) use ($assessmentFor) {
                    $q->whereRaw(
                        'LOWER(assessmentFor) = ?',
                        [$assessmentFor]
                    );
                }
            );
        }

        if (!empty($filters['weeklyOrMonthly'])) {
            $frequency = strtolower(
                trim($filters['weeklyOrMonthly'])
            );

            $query->where(function ($q) use ($frequency) {
                $q->whereRaw(
                    'LOWER(weeklyOrMonthly) = ?',
                    [$frequency]
                )
                ->orWhereHas(
                    'assesment',
                    function ($subQuery) use ($frequency) {
                        $subQuery->whereRaw(
                            'LOWER(weeklyOrMonthly) = ?',
                            [$frequency]
                        );
                    }
                );
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Assessment Month
        | Example: 2026-08
        |--------------------------------------------------------------------------
        */

        if (!empty($filters['month'])) {
            $month = $filters['month'];

            $query->whereHas(
                'assesment',
                function ($q) use ($month) {
                    $q->where(
                        'month',
                        'LIKE',
                        $month . '%'
                    );
                }
            );
        }

        /*
        |--------------------------------------------------------------------------
        | Assessment Result Date Range
        |--------------------------------------------------------------------------
        */

        if (
            !empty($filters['startDate']) &&
            !empty($filters['endDate'])
        ) {
            $query->whereBetween(
                'date',
                [
                    $filters['startDate'],
                    $filters['endDate'],
                ]
            );
        } elseif (!empty($filters['startDate'])) {
            $query->where(
                'date',
                '>=',
                $filters['startDate']
            );
        } elseif (!empty($filters['endDate'])) {
            $query->where(
                'date',
                '<=',
                $filters['endDate']
            );
        }

        if (!empty($filters['status'])) {
            $status = strtolower(
                trim($filters['status'])
            );

            $query->whereRaw(
                'LOWER(status) = ?',
                [$status]
            );
        }

        $results = $query
            ->orderBy('date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | Build Report Groups
        |--------------------------------------------------------------------------
        */

        $reportData = [];

        $allPercentages = [];
        $allEmployeeIds = [];
        $totalEmployeeRows = 0;

        foreach ($results as $result) {
            $group = $this->buildResultGroup(
                $result,
                $reportType
            );

            if (!$group) {
                continue;
            }

            /*
             * Optional employee filter
             */
            if (!empty($filters['employeeId'])) {
                $employeeId = (int) $filters['employeeId'];

                $group['employees'] = collect(
                    $group['employees']
                )
                    ->filter(function ($item) use ($employeeId) {
                        return (int) $item['employeeId']
                            === $employeeId;
                    })
                    ->values()
                    ->all();

                $group = $this->recalculateGroupSummary(
                    $group
                );
            }

            foreach ($group['employees'] as $employee) {
                $totalEmployeeRows++;

                if (!empty($employee['employeeId'])) {
                    $allEmployeeIds[] =
                        $employee['employeeId'];
                }

                $allPercentages[] =
                    $employee['percentage'];
            }

            $reportData[] = $group;
        }

        /*
        |--------------------------------------------------------------------------
        | Monthly Service Bill Calculation
        |--------------------------------------------------------------------------
        */

        $reportData = $this->applyServiceBillCalculation(
            $reportData,
            $serviceBillMinPercentage
        );


        /*
        |--------------------------------------------------------------------------
        | Overall Summary
        |--------------------------------------------------------------------------
        */

        $globalAverage = count($allPercentages) > 0
            ? array_sum($allPercentages) /
                count($allPercentages)
            : 0;

        return [
            'reportType' => $reportType,

            'reportTitle' => $reportType === 'performance'
                ? 'Performance Question Wise Assessment Report'
                : 'KPI Question Wise Assessment Report',

            'filters' => $filters,

            'summary' => [
                'assessmentResultCount' => count($reportData),

                'employeeRows' =>
                    $totalEmployeeRows,

                'uniqueEmployees' =>
                    count(
                        array_unique(
                            array_filter($allEmployeeIds)
                        )
                    ),

                'averagePercentage' =>
                    round($globalAverage, 2),

                'highestPercentage' =>
                    count($allPercentages) > 0
                        ? round(max($allPercentages), 2)
                        : 0,

                'lowestPercentage' =>
                    count($allPercentages) > 0
                        ? round(min($allPercentages), 2)
                        : 0,
            ],

            'data' => $reportData,
        ];
    }

    /**
     * Build one AssessmentResult group.
     */
    private function buildResultGroup(
        AssessmentResult $result,
        string $reportType
    ) {
        $assessment = $result->assesment;

        if (!$assessment) {
            return null;
        }

        $details = $this->decodeDetails(
            $result->details
        );

        if (empty($details)) {
            return null;
        }

        $assessmentFor = strtolower(
            trim($assessment->assessmentFor ?? '')
        );

        $config = $this->getQuestionConfig(
            $assessmentFor
        );

        if (!$config) {
            return null;
        }

        /*
        |--------------------------------------------------------------------------
        | Safety check
        |--------------------------------------------------------------------------
        */

        if (
            $reportType === 'kpi' &&
            $config['questionType'] !== 'For KPI Question'
        ) {
            return null;
        }

        if (
            $reportType === 'performance' &&
            $config['questionType'] !== 'For Performance Question'
        ) {
            return null;
        }

        /*
        |--------------------------------------------------------------------------
        | Saved Q keys
        |--------------------------------------------------------------------------
        */

        $questionKeys = $this->getQuestionKeys(
            $details
        );

        /*
        |--------------------------------------------------------------------------
        | Matching KPI Questions
        |--------------------------------------------------------------------------
        */

        $departmentId =
            $result->departmentId
            ?? $assessment->departmentId;

        $questionQuery = KPIQuestion::query()
            ->with('departmentId')
            ->where(
                'kpiOrPerformanceQue',
                $config['questionType']
            )
            ->where(
                $config['questionField'],
                1
            );

        if ($departmentId) {
            $questionQuery->where(
                'department',
                $departmentId
            );
        }

        /*
         * Must match current TakeAssessment ordering.
         * KPIQuestionController uses latest().
         */
        $questionRecords = $questionQuery
            ->orderBy('id', 'desc')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | Build question definitions
        |--------------------------------------------------------------------------
        */

        $questions = [];

        foreach (
            $questionKeys as $index => $key
        ) {
            $question = $questionRecords
                ->get($index);

            $fallbackMark =
                count($questionKeys) > 0
                    ? (
                        (float) $assessment->totalMark
                        / count($questionKeys)
                    )
                    : 0;

            $questions[] = [
                'key' => $key,

                'id' => $question?->id,

                'question' =>
                    $question?->question
                    ?? $key,

                'perQueMark' =>
                    $question?->perQueMark
                    ?? $fallbackMark,

                'questionType' =>
                    $config['questionType'],
            ];
        }

        /*
        |--------------------------------------------------------------------------
        | Employee Facility Data
        |--------------------------------------------------------------------------
        */

        $employeeIds = collect($details)
            ->map(function ($row) {
                return $row['employeeId']
                    ?? $row['EmployeeId']
                    ?? null;
            })
            ->filter()
            ->unique()
            ->values();

        $facilityGroups = EmployeeFacility::query()
            ->with([
                'employee',
                'company',
                'sector',
                'department',
                'designation',
            ])
            ->whereIn(
                'employeeId',
                $employeeIds
            )
            ->orderBy('id', 'desc')
            ->get()
            ->groupBy('employeeId');

        /*
        |--------------------------------------------------------------------------
        | Build employee rows
        |--------------------------------------------------------------------------
        */

        $employees = [];

        foreach ($details as $record) {
            $employeeId =
                $record['employeeId']
                ?? $record['EmployeeId']
                ?? null;

            $facility = null;

            if ($employeeId) {
                $candidates =
                    $facilityGroups->get(
                        $employeeId,
                        collect()
                    );

                /*
                 * Prefer same sector facility.
                 */
                $facility =
                    $candidates->firstWhere(
                        'sectorId',
                        $result->sectorId
                    )
                    ?? $candidates->first();
            }

            $marks = [];

            foreach ($questionKeys as $key) {
                $marks[$key] = isset($record[$key])
                    ? (float) $record[$key]
                    : 0;
            }

            $obtainedMark =
                isset($record['Total'])
                    ? (float) $record['Total']
                    : array_sum($marks);

            $totalMark =
                (float) ($assessment->totalMark ?? 0);

            $percentage =
                $totalMark > 0
                    ? ($obtainedMark / $totalMark) * 100
                    : 0;

            /*
            |--------------------------------------------------------------------------
            | Employee name
            |--------------------------------------------------------------------------
            */

            $employeeName =
                $record['Employee']
                ?? null;

            if ($facility?->employee) {
                $employeeName =
                    trim(
                        $facility->employee->first_name
                        . ' '
                        . $facility->employee->last_name
                    );
            }

            $employees[] = [
                'employeeId' =>
                    $employeeId,

                'employeeCode' =>
                    $facility?->employee?->emp_id,

                'employeeName' =>
                    $employeeName,

                'company' => [
                    'id' =>
                        $facility?->company?->id,

                    'name' =>
                        $facility?->company?->nameEn,
                ],

                'sector' => [
                    'id' =>
                        $facility?->sector?->id,

                    'name' =>
                        $facility?->sector?->name,
                ],

                'department' => [
                    'id' =>
                        $facility?->department?->id,

                    'name' =>
                        $facility?->department?->name,
                ],

                'designation' => [
                    'id' =>
                        $facility?->designation?->id,

                    'name' =>
                        $facility?->designation?->name,

                    'facilityType' =>
                        $facility?->designation?->facilityType,
                ],

                'grossSalary' =>
                    $facility?->sGross,

                'serviceBill' =>
                    $facility?->serviceBill,

                'marks' => $marks,

                'obtainedMark' =>
                    round($obtainedMark, 2),

                'totalMark' =>
                    round($totalMark, 2),

                'percentage' =>
                    round($percentage, 2),

                'rank' => null,
            ];
        }

        /*
        |--------------------------------------------------------------------------
        | Sort employees by Percentage / Total
        |--------------------------------------------------------------------------
        */

        usort(
            $employees,
            function ($a, $b) {
                if (
                    $a['percentage']
                    == $b['percentage']
                ) {
                    return
                        $b['obtainedMark']
                        <=> $a['obtainedMark'];
                }

                return
                    $b['percentage']
                    <=> $a['percentage'];
            }
        );

        /*
        |--------------------------------------------------------------------------
        | Dense Rank
        |--------------------------------------------------------------------------
        */

        $lastScore = null;
        $rank = 0;

        foreach (
            $employees as $index => &$employee
        ) {
            $score =
                $employee['percentage'];

            if (
                $lastScore === null ||
                $score != $lastScore
            ) {
                $rank++;
                $lastScore = $score;
            }

            $employee['rank'] = $rank;
        }

        unset($employee);

        /*
        |--------------------------------------------------------------------------
        | Question Analysis
        |--------------------------------------------------------------------------
        */

        $questionSummary = [];

        foreach ($questions as $question) {
            $key = $question['key'];

            $scores = array_map(
                function ($employee) use ($key) {
                    return
                        (float)
                        ($employee['marks'][$key] ?? 0);
                },
                $employees
            );

            $average =
                count($scores) > 0
                    ? array_sum($scores)
                        / count($scores)
                    : 0;

            $fullMark =
                (float)
                ($question['perQueMark'] ?? 0);

            $averagePercentage =
                $fullMark > 0
                    ? ($average / $fullMark) * 100
                    : 0;

            $questionSummary[] = [
                'key' => $key,

                'question' =>
                    $question['question'],

                'fullMark' =>
                    round($fullMark, 2),

                'averageMark' =>
                    round($average, 2),

                'averagePercentage' =>
                    round(
                        $averagePercentage,
                        2
                    ),
            ];
        }

        /*
        |--------------------------------------------------------------------------
        | Group summary
        |--------------------------------------------------------------------------
        */

        $percentages = array_column(
            $employees,
            'percentage'
        );

        $averagePercentage =
            count($percentages) > 0
                ? array_sum($percentages)
                    / count($percentages)
                : 0;

        return [
            'resultId' => $result->id,

            'date' => $result->date,

            'status' => $result->status,

            'sector' => [
                'id' =>
                    $result->sector?->id,

                'name' =>
                    $result->sector?->name,
            ],

            'department' => [
                'id' =>
                    $result->department?->id
                    ?? $assessment->department?->id,

                'name' =>
                    $result->department?->name
                    ?? $assessment->department?->name,
            ],

            'weeklyOrMonthly' =>
                $result->weeklyOrMonthly
                ?? $assessment->weeklyOrMonthly,

            'assessedBy' =>
                $result->createdBy?->name,

            'assessment' => [
                'id' =>
                    $assessment->id,

                'name' =>
                    $assessment->name,

                'assessmentFor' =>
                    $assessment->assessmentFor,

                'month' =>
                    $assessment->month,

                'weeklyOrMonthly' =>
                    $assessment->weeklyOrMonthly,

                'totalMark' =>
                    (float)
                    $assessment->totalMark,
            ],

            'questionType' =>
                $config['questionType'],

            'questions' =>
                $questions,

            'questionSummary' =>
                $questionSummary,

            'employees' =>
                $employees,

            'summary' => [
                'employeeCount' =>
                    count($employees),

                'questionCount' =>
                    count($questions),

                'totalMark' =>
                    (float)
                    $assessment->totalMark,

                'averagePercentage' =>
                    round(
                        $averagePercentage,
                        2
                    ),

                'highestPercentage' =>
                    count($percentages) > 0
                        ? max($percentages)
                        : 0,

                'lowestPercentage' =>
                    count($percentages) > 0
                        ? min($percentages)
                        : 0,
            ],
        ];
    }

    /**
     * Question config
     */
    private function getQuestionConfig(
        string $assessmentFor
    ) {
        $map = [
            'officer' => [
                'questionType' =>
                    'For KPI Question',

                'questionField' =>
                    'forOfficer',
            ],

            'worker' => [
                'questionType' =>
                    'For KPI Question',

                'questionField' =>
                    'forWorker',
            ],

            'supervisor' => [
                'questionType' =>
                    'For KPI Question',

                'questionField' =>
                    'forSupervisor',
            ],

            'performance officer' => [
                'questionType' =>
                    'For Performance Question',

                'questionField' =>
                    'performanceForOfficer',
            ],

            'performance worker' => [
                'questionType' =>
                    'For Performance Question',

                'questionField' =>
                    'performanceForWorker',
            ],

            'performance supervisor' => [
                'questionType' =>
                    'For Performance Question',

                'questionField' =>
                    'performanceForSupervisor',
            ],
        ];

        return $map[$assessmentFor] ?? null;
    }

    /**
     * Decode existing double encoded details safely.
     */
    private function decodeDetails($details)
    {
        if (is_array($details)) {
            return $details;
        }

        $decoded = json_decode(
            $details,
            true
        );

        if (is_string($decoded)) {
            $decoded = json_decode(
                $decoded,
                true
            );
        }

        return is_array($decoded)
            ? $decoded
            : [];
    }

    /**
     * Get Q1, Q2 ... Qn
     */
    private function getQuestionKeys(
        array $details
    ) {
        $keys = [];

        foreach ($details as $row) {
            foreach (
                array_keys($row) as $key
            ) {
                if (
                    preg_match(
                        '/^Q\d+$/i',
                        $key
                    )
                ) {
                    $keys[$key] = $key;
                }
            }
        }

        $keys = array_values($keys);

        usort(
            $keys,
            function ($a, $b) {
                return
                    (int) substr($a, 1)
                    <=>
                    (int) substr($b, 1);
            }
        );

        return $keys;
    }

    /**
 * Monthly Service Bill Eligibility Calculation
 */
private function applyServiceBillCalculation(
    array $reportData,
    float $threshold
) {
    // Safety
    $threshold = max(
        0,
        min(100, $threshold)
    );

    /*
    |--------------------------------------------------------------------------
    | Step 1: Employee Monthly Total
    |--------------------------------------------------------------------------
    */

    $monthlyEmployeeMap = [];

    foreach ($reportData as $group) {

        if (empty($group['date'])) {
            continue;
        }

        $monthKey = Carbon::parse(
            $group['date']
        )->format('Y-m');

        foreach (
            ($group['employees'] ?? []) as $employee
        ) {
            $employeeId =
                $employee['employeeId'] ?? null;

            if (!$employeeId) {
                continue;
            }

            $key =
                $monthKey . '-' . $employeeId;

            if (
                !isset(
                    $monthlyEmployeeMap[$key]
                )
            ) {
                $monthlyEmployeeMap[$key] = [
                    'employeeId' =>
                        $employeeId,

                    'month' =>
                        $monthKey,

                    'obtainedMark' =>
                        0,

                    'totalMark' =>
                        0,
                ];
            }

            $monthlyEmployeeMap[$key][
                'obtainedMark'
            ] +=
                (float)
                ($employee['obtainedMark'] ?? 0);

            $monthlyEmployeeMap[$key][
                'totalMark'
            ] +=
                (float)
                ($employee['totalMark'] ?? 0);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Step 2: Monthly Percentage
    |--------------------------------------------------------------------------
    */

    foreach (
        $monthlyEmployeeMap as
        $key => &$monthlyEmployee
    ) {
        $monthlyEmployee['percentage'] =
            $monthlyEmployee['totalMark'] > 0
                ? (
                    $monthlyEmployee[
                        'obtainedMark'
                    ]
                    /
                    $monthlyEmployee[
                        'totalMark'
                    ]
                ) * 100
                : 0;

        $monthlyEmployee['percentage'] =
            round(
                $monthlyEmployee['percentage'],
                2
            );
    }

    unset($monthlyEmployee);

    /*
    |--------------------------------------------------------------------------
    | Step 3: Employee Row- Service Bill Result attach
    |--------------------------------------------------------------------------
    */

    foreach ($reportData as &$group) {

        if (empty($group['date'])) {
            continue;
        }

        $monthKey = Carbon::parse(
            $group['date']
        )->format('Y-m');

        $payableServiceBillTotal = 0;

        $eligibleEmployeeCount = 0;
        $notEligibleEmployeeCount = 0;

        foreach (
            $group['employees'] as &$employee
        ) {
            $employeeId =
                $employee['employeeId'] ?? null;

            $key =
                $monthKey . '-' . $employeeId;

            $monthlyData =
                $monthlyEmployeeMap[$key]
                ?? [
                    'obtainedMark' => 0,
                    'totalMark' => 0,
                    'percentage' => 0,
                ];

            $originalServiceBill =
                (float)
                ($employee['serviceBill'] ?? 0);

            $eligible =
                $monthlyData['totalMark'] > 0
                &&
                $monthlyData['percentage']
                    >= $threshold;

            $payableServiceBill =
                $eligible
                    ? $originalServiceBill
                    : 0;

            /*
            |--------------------------------------------------------------------------
            | API Response Fields
            |--------------------------------------------------------------------------
            */

            $employee[
                'monthlyObtainedMark'
            ] = round(
                $monthlyData['obtainedMark'],
                2
            );

            $employee[
                'monthlyTotalMark'
            ] = round(
                $monthlyData['totalMark'],
                2
            );

            $employee[
                'monthlyPercentage'
            ] = round(
                $monthlyData['percentage'],
                2
            );

            $employee[
                'serviceBillMinPercentage'
            ] = $threshold;

            $employee[
                'serviceBillEligible'
            ] = $eligible;

            $employee[
                'payableServiceBill'
            ] = round(
                $payableServiceBill,
                2
            );

            if ($eligible) {
                $eligibleEmployeeCount++;
            } else {
                $notEligibleEmployeeCount++;
            }

            $payableServiceBillTotal +=
                $payableServiceBill;
        }

        unset($employee);

        /*
        |--------------------------------------------------------------------------
        | Group Summary
        |--------------------------------------------------------------------------
        */

        $group['summary'][
            'serviceBillMinPercentage'
        ] = $threshold;

        $group['summary'][
            'payableServiceBillTotal'
        ] = round(
            $payableServiceBillTotal,
            2
        );

        $group['summary'][
            'serviceBillEligibleEmployees'
        ] = $eligibleEmployeeCount;

        $group['summary'][
            'serviceBillNotEligibleEmployees'
        ] = $notEligibleEmployeeCount;
    }

    unset($group);

    return $reportData;
}

    /**
     * Recalculate after employee filter
     */
    private function recalculateGroupSummary(
        array $group
    ) {
        $employees =
            $group['employees'] ?? [];

        $percentages = array_column(
            $employees,
            'percentage'
        );

        $average =
            count($percentages) > 0
                ? array_sum($percentages)
                    / count($percentages)
                : 0;

        $group['summary'][
            'employeeCount'
        ] = count($employees);

        $group['summary'][
            'averagePercentage'
        ] = round($average, 2);

        $group['summary'][
            'highestPercentage'
        ] = count($percentages) > 0
            ? max($percentages)
            : 0;

        $group['summary'][
            'lowestPercentage'
        ] = count($percentages) > 0
            ? min($percentages)
            : 0;

        return $group;
    }
}
