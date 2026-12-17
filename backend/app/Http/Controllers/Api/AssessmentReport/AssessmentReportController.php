<?php

namespace App\Http\Controllers\Api\AssessmentReport;

use App\Http\Controllers\Controller;
use App\Services\KpiAssessmentReport\AssessmentQuestionWiseReportService;
use Illuminate\Http\Request;

class AssessmentReportController extends Controller
{
    public function questionWiseReport(
        Request $request,
        AssessmentQuestionWiseReportService $service
    ) {
        try {
            $request->validate([
                'reportType' =>
                    'required|in:kpi,performance',

                'sectorId' =>
                    'nullable|integer',

                'departmentId' =>
                    'nullable|integer',

                'assessmentId' =>
                    'nullable|integer',

                'employeeId' =>
                    'nullable|integer',

                'assessmentFor' =>
                    'nullable|string',

                'weeklyOrMonthly' =>
                    'nullable|string',

                'month' =>
                    'nullable|string',

                'startDate' =>
                    'nullable|date',

                'endDate' =>
                    'nullable|date',

                'status' =>
                    'nullable|string',
                // ADD THIS
                'serviceBillMinPercentage' =>
                'nullable|numeric|min:0|max:100',
            ]);

            $report = $service->getReport([
                'reportType' =>
                    $request->reportType,

                'sectorId' =>
                    $request->sectorId,

                'departmentId' =>
                    $request->departmentId,

                'assessmentId' =>
                    $request->assessmentId,

                'employeeId' =>
                    $request->employeeId,

                'assessmentFor' =>
                    $request->assessmentFor,

                'weeklyOrMonthly' =>
                    $request->weeklyOrMonthly,

                'month' =>
                    $request->month,

                'startDate' =>
                    $request->startDate,

                'endDate' =>
                    $request->endDate,

                'status' =>
                    $request->status,

                // ADD THIS
                'serviceBillMinPercentage' =>
                $request->input(
                    'serviceBillMinPercentage',
                    80
                ),
            ]);

            return response()->json([
                'success' => true,
                'message' =>
                    'Assessment report retrieved successfully.',
                'data' => $report,
            ], 200);

        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to load assessment report.', 500);
        }
    }
}