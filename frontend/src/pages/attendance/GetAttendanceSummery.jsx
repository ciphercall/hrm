import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import EmployeeAttendanceReportView from "./GetAttendanceSummary/components/EmployeeAttendanceReportView";
import useGetAttendanceSummary from "./hooks/useGetAttendanceSummary";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/Attendance.css";
import "./css/EmployeeAttendanceCount.css";

// employee attendance count filter, report table এবং print controls render করে।
export default function GetAttendanceSummary({ initialPrint = false }) {
  const state = useGetAttendanceSummary(initialPrint);
  const {
    query,
    report,
    choiceLoading,
    choiceError,
    setChoiceRetry,
    loading,
    error,
    print,
    setPrint,
    reduced,
    refresh,
    search,
    reset,
    fields,
    columns,
    csv,
    summarySections,
    pdfColumns,
  } = state;

  return (
    <div className="circular-workspace employee-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>EMPLOYEE ATTENDANCE COUNT</h1>
          <p>
            Review employee attendance records and totals for a selected period.
          </p>
        </div>
      </header>
      <GlobalFilters
        title="Find employee attendance"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={query ? refresh : undefined}
        actions={
          <>
            <ExportCSV data={csv} />
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
              disabled={!query || loading}
              onClick={() => setPrint((current) => !current)}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </>
        }
      />
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button
            type="button"
            onClick={() => setChoiceRetry((current) => current + 1)}
          >
            Retry employees
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <EmployeeAttendanceReportView
        print={print}
        reduced={reduced}
        report={report}
        loading={loading}
        choiceLoading={choiceLoading}
        hasQuery={Boolean(query)}
        pdfColumns={pdfColumns}
        summarySections={summarySections}
        columns={columns}
        onRowLabel={(row) => row.employeeName}
      />
    </div>
  );
}
