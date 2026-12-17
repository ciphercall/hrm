import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import AttendanceTrackReportView from "./EmployeeAttendanceTrack/components/AttendanceTrackReportView";
import useEmployeeAttendanceTrack from "./hooks/useEmployeeAttendanceTrack";
import { dateLabel } from "./attendanceFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/Attendance.css";
import "./css/EmployeeAttendanceCount.css";
import "./css/EmployeeAttendanceTrack.css";

// attendance tracking page-এর filters, result table, print এবং save actions দেখায়।
export default function EmployeeAttendanceTrack() {
  const {
    canUpdate,
    canPrint,
    query,
    report,
    loading,
    saving,
    error,
    print,
    setPrint,
    choices,
    choiceLoading,
    choiceError,
    setChoiceRetry,
    reduced,
    pending,
    search,
    reset,
    reload,
    save,
    columns,
    count,
    fields,
    csv,
    summarySections,
    pdfColumns,
  } = useEmployeeAttendanceTrack();

  return (
    <div className="circular-workspace employee-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>EMPLOYEE ATTENDANCE TRACK</h1>
          <p>
            Review daily attendance and update individual records for a selected
            employee.
          </p>
        </div>
      </header>
      <GlobalFilters
        title="Find attendance tracking"
        fields={fields}
        loading={loading || saving}
        onSearch={search}
        onReset={reset}
        onRefresh={query ? reload : undefined}
        actions={
          <>
            <ExportCSV data={csv} />
            {canPrint && (
              <button
                type="button"
                className="global-filters-link global-filters-print"
                disabled={!report.filters || loading || saving}
                aria-pressed={print}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            )}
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
            Retry choices
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          {report.filters && (
            <button type="button" onClick={reload} disabled={loading || saving}>
              Retry
            </button>
          )}
        </div>
      )}
      {report.filters && (
        <section className="track-employee-summary">
          <strong>
            {choices.employees.find(
              (row) => row.value === report.filters.employee
            )?.label || report.filters.employee}
          </strong>
          <span>
            {choices.sectors.find((row) => row.value === report.filters.sector)
              ?.label || report.filters.sector}{" "}
            · {dateLabel(report.filters.start)} –{" "}
            {dateLabel(report.filters.end)}
          </span>
        </section>
      )}
      <AttendanceTrackReportView
        print={print}
        reduced={reduced}
        canPrint={canPrint}
        report={report}
        loading={loading}
        choiceLoading={choiceLoading}
        query={query}
        pdfColumns={pdfColumns}
        summarySections={summarySections}
        columns={columns}
        count={count}
        onRowLabel={(row) => dateLabel(row.date)}
      />
      {canUpdate && report.filters && (
        <footer className="track-save-footer">
          <p>
            {pending.length} unsaved changes · Leave can only be selected when
            leave exists for that date.
          </p>
          <button
            type="button"
            className="employee-button primary"
            onClick={save}
            disabled={!pending.length || loading || saving}
          >
            <Icon icon="heroicons:check" />
            {saving
              ? "Updating…"
              : `Update ${pending.length || ""} attendance records`}
          </button>
        </footer>
      )}
    </div>
  );
}
