import React, { useState } from "react";
import { useReducedMotion } from "framer-motion";
import TeamAttendanceFilters from "./SingleEmployeeAttendanceDetails/components/TeamAttendanceFilters";
import TeamEmployeeAttendanceView from "./SingleEmployeeAttendanceDetails/components/TeamEmployeeAttendanceView";
import TeamAttendanceReport from "./SingleEmployeeAttendanceDetails/components/TeamAttendanceReport";
import useTeamAttendanceColumns from "./SingleEmployeeAttendanceDetails/hooks/useTeamAttendanceColumns";
import useTeamAttendanceFilters from "./SingleEmployeeAttendanceDetails/hooks/useTeamAttendanceFilters";
import useTeamAttendanceOptions from "./SingleEmployeeAttendanceDetails/hooks/useTeamAttendanceOptions";
import useTeamAttendanceResult from "./SingleEmployeeAttendanceDetails/hooks/useTeamAttendanceResult";
import useTeamAttendancePrint from "./SingleEmployeeAttendanceDetails/hooks/useTeamAttendancePrint";
import {
  defaults,
  validateFilters,
  employeeLabel,
  dateLabel,
  summaryPdfColumns,
  dailyPdfColumns,
  dailyDetailFields,
  flattenDaily,
  csvRows,
} from "./teamAttendanceFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/TeamAttendanceDetails.css";

// Team attendance filters, paginated result, employee details এবং print report জোড়ে।
export default function SingleEmployeeAttendanceDetails() {
  const [draft, setDraft] = useState(defaults),
    [applied, setApplied] = useState(null);
  const [choiceRetry, setChoiceRetry] = useState(0),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(100);
  const [retry, setRetry] = useState(0),
    [selected, setSelected] = useState(null),
    [print, setPrint] = useState(false);
  const [mode, setMode] = useState("summary"),
    [scope, setScope] = useState("page"),
    [printRetry, setPrintRetry] = useState(0);
  const reduced = useReducedMotion();
  const options = useTeamAttendanceOptions(draft.sectorId, choiceRetry);
  const report = useTeamAttendanceResult(
    applied,
    page,
    limit,
    retry,
    setSelected
  );
  const printState = useTeamAttendancePrint(print, scope, applied, printRetry);
  // Draft input validate করে label-সহ applied query বানিয়ে page one-এ যায়।
  function apply(next) {
    const message = validateFilters(next);
    if (message) {
      report.setError(message);
      return;
    }
    setPrint(false);
    setApplied({
      ...next,
      sectorLabel:
        options.sectors.find((item) => item.value === next.sectorId)?.label ||
        "All accessible sectors",
      employeeLabel:
        options.employees.find((item) => item.value === next.employeeId)
          ?.label ||
        next.employeeId ||
        "All employees in scope",
    });
    setPage(1);
    report.setError("");
  }
  const fields = useTeamAttendanceFilters({
    draft,
    setDraft,
    sectors: options.sectors,
    employees: options.employees,
    employeeLoading: options.employeeLoading,
  });
  const columns = useTeamAttendanceColumns({ reduced, onSelect: setSelected });
  const effective = report.result.applied || applied;
  const exportEmployees =
    scope === "all" && print ? printState.rows : report.result.rows;
  const printData =
    mode === "summary" ? exportEmployees : flattenDaily(exportEmployees);
  // Active search, page scope ও schedule-কে print report summary-তে দেয়।
  const sections = effective
    ? [
        {
          title: "Applied filters",
          fields: [
            { label: "Sector", value: effective.sectorLabel },
            { label: "Employee", value: effective.employeeLabel },
            {
              label: "Period",
              value: `${effective.dateFrom} – ${effective.dateTo}`,
            },
            { label: "Office start", value: effective.officeStart },
            { label: "Tolerance", value: `${effective.toleranceMinutes} min` },
            {
              label: "Scope",
              value:
                scope === "all"
                  ? "All filtered employees"
                  : `Page ${report.result.page} · ${report.result.rows.length} of ${report.result.total} employees`,
            },
          ],
        },
      ]
    : [];
  if (selected && effective)
    return (
      <div className="team-attendance-workspace">
        <TeamEmployeeAttendanceView
          row={selected}
          applied={effective}
          sectorLabel={effective.sectorLabel}
          onBack={() => setSelected(null)}
        />
      </div>
    );
  return (
    <div className="circular-workspace employee-workspace team-attendance-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>TEAM ATTENDANCE DETAILS</h1>
          <p>
            Employee summaries and daily attendance, based on the applied period
            and schedule.
          </p>
        </div>
      </header>
      <TeamAttendanceFilters
        fields={fields}
        loading={report.loading}
        printLoading={printState.loading}
        onSearch={() => apply(draft)}
        onReset={() => {
          const next = defaults();
          setDraft(next);
          apply(next);
        }}
        onRefresh={() =>
          applied ? setRetry((value) => value + 1) : apply(draft)
        }
        applied={applied}
        result={report.result}
        csvData={csvRows(exportEmployees)}
        print={print}
        onTogglePrint={() => setPrint((value) => !value)}
        sectorError={options.sectorError}
        employeeError={options.employeeError}
        onRetryOptions={() => setChoiceRetry((value) => value + 1)}
        error={report.error}
        onRetry={() => setRetry((value) => value + 1)}
      />
      <TeamAttendanceReport
        print={print}
        reduced={reduced}
        mode={mode}
        setMode={setMode}
        scope={scope}
        setScope={setScope}
        printLoading={printState.loading}
        printError={printState.error}
        onRetryPrint={() => setPrintRetry((value) => value + 1)}
        printData={printData}
        summaryPdfColumns={summaryPdfColumns}
        dailyPdfColumns={dailyPdfColumns}
        dailyDetailFields={dailyDetailFields}
        employeeLabel={employeeLabel}
        sections={sections}
        effective={effective}
        dateLabel={dateLabel}
        columns={columns}
        result={report.result}
        applied={applied}
        loading={report.loading}
        onPageChange={(next) => {
          setPage(next);
          setRetry((value) => value + 1);
        }}
        onRowsPerPageChange={(next) => {
          setLimit(next);
          setPage(1);
          setRetry((value) => value + 1);
        }}
      />
    </div>
  );
}
