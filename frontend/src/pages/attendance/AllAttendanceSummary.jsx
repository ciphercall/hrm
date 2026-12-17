import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useReducedMotion } from "framer-motion";
import AttendanceService from "@/services/AttendanceService";
import SectorService, { sectorLabel } from '@/services/SectorService';
import DepartmentService from "@/services/DepartmentService";
import DesignationService from "@/services/DesignationService";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { value, dateLabel } from "./attendanceFields";
import AttendanceSummaryDialog from "./AllAttendanceSummary/components/AttendanceSummaryDialog";
import AttendanceSummaryFilters from "./AllAttendanceSummary/components/AttendanceSummaryFilters";
import AttendanceSummaryReportView from "./AllAttendanceSummary/components/AttendanceSummaryReportView";
import useAttendanceSummaryColumns from "./AllAttendanceSummary/hooks/useAttendanceSummaryColumns";
import useAttendanceSummaryFilters from "./AllAttendanceSummary/hooks/useAttendanceSummaryFilters";
import useAttendanceLeaveSync from "./AllAttendanceSummary/hooks/useAttendanceLeaveSync";
import {
  defaults,
  requestParams,
  normalizeReport,
  employeeLabel,
  availableLeave,
  incrementSalary,
  leaveAmount,
  money,
  pdfColumns,
} from "./totalSummaryFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/Attendance.css";
import "./css/TotalAttendanceSummary.css";
const dutyDateSections = [
  {
    title: "Extra duty dates",
    values: (row) =>
      [...(row.extraDutyDates || [])].filter(Boolean).sort().map(dateLabel),
    emptyMessage: "No extra duty dates found.",
    compact: true,
    emptyAlign: "center",
    hideWhenEmpty: true,
  },
];
export default function AllAttendanceSummary({ initialPrint = false }) {
  const { user } = useSelector((state) => state.auth),
    [params] = useSearchParams();
  const can = (permission) =>
    new AuthorizationService(user || null).canRender(
      [permission],
      user?.permissions || []
    );
  const canPrint = can(permissions.allAttendanceSummary.print),
    canSync = can(permissions.allAttendanceSummary.sync),
    canSalary = can(permissions.allAttendanceSummary.incSalary);
  const [filters, setFilters] = useState(() => {
    const initial = defaults();
    if (initialPrint) {
      for (const [key, param] of Object.entries({
        sector: "sectorId",
        department: "departmentId",
        designation: "designationId",
        facility: "facilityType",
        search: "search",
        start: "startDate",
        end: "endDate",
        scope: "attendanceScope",
        unpaid: "countUnpaidInSpent",
        salary: "incrementSalaryType",
        deduction: "absentDeduction",
      }))
        if (params.has(param)) initial[key] = params.get(param);
    }
    return initial;
  });
  const [query, setQuery] = useState(() => ({
      enabled: initialPrint,
      filters: { ...filters },
      page: 1,
      limit: 50,
    })),
    [report, setReport] = useState({
      rows: [],
      meta: {},
      total: 0,
      filters: { ...filters },
    }),
    [loading, setLoading] = useState(initialPrint),
    [error, setError] = useState(""),
    [print, setPrint] = useState(initialPrint);
  const [choices, setChoices] = useState({
      sectors: [],
      departments: [],
      designations: [],
    }),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0),
    [view, setView] = useState(null);
  const reduced = useReducedMotion(),
    refresh = useCallback(() => setQuery((current) => ({ ...current })), []);
  const { syncing, syncLeave } = useAttendanceLeaveSync({
    report,
    sectors: choices.sectors,
    canSync,
    loading,
    refresh,
  });
  // Report filter-এর dropdown option একসঙ্গে আনে এবং partial failure জানায়।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      new SectorService().getAll(),
      new DepartmentService().getAll(),
      new DesignationService().getAll(),
    ]).then((results) => {
      if (!active) return;
      setChoices((current) => {
        const next = { ...current };
        ["sectors", "departments", "designations"].forEach((key, index) => {
          if (results[index].status === "fulfilled")
            next[key] = (results[index].value || []).map((row) => ({
              value: String(row.id),
              label: key === "sectors" ? sectorLabel(row) : row.name,
              parent: String(row.department?.id ?? row.departmentId ?? ""),
            }));
        });
        return next;
      });
      setChoiceError(
        results.some((result) => result.status === "rejected")
          ? "Some filter choices could not be loaded."
          : ""
      );
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Applied filters ও pagination অনুযায়ী attendance summary আনে।
  useEffect(() => {
    if (!query.enabled) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const f = query.filters;
    if (!f.start || !f.end || f.start > f.end) {
      setError("Choose a valid From date and To date.");
      setLoading(false);
      return;
    }
    new AttendanceService()
      .getAllAttendanceSummary(requestParams(f, query.page, query.limit), {
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;
        const next = normalizeReport(response),
          last = Math.max(1, Math.ceil(next.total / query.limit));
        if (query.page > last) {
          setQuery((current) => ({ ...current, page: last }));
          return;
        }
        setReport({ ...next, filters: { ...f } });
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(
            err?.response?.data?.message ||
              "Unable to load total attendance summary. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);
  const salaryType = canSalary ? report.filters.salary : "",
    pdf = useMemo(() => pdfColumns(salaryType), [salaryType]);
  const totals = useMemo(
    () =>
      report.rows.reduce(
        (sum, row) => ({
          present: sum.present + (Number(row.totalPresent) || 0),
          absent: sum.absent + (Number(row.totalAbsent) || 0),
          available: sum.available + availableLeave(row),
          salary: sum.salary + incrementSalary(row, salaryType),
          amount: sum.amount + leaveAmount(row, salaryType),
        }),
        { present: 0, absent: 0, available: 0, salary: 0, amount: 0 }
      ),
    [report.rows, salaryType]
  );
  const columns = useAttendanceSummaryColumns({
    salaryType,
    onView: setView,
  });

  const fields = useAttendanceSummaryFilters({
    filters,
    setFilters,
    choices,
    canSalary,
  });
  function search() {
    // Date, deduction এবং selected-sector scope যাচাই করে search চালায়।
    if (!filters.start || !filters.end || filters.start > filters.end) {
      setError("Choose a valid From date and To date.");
      return;
    }
    if (
      !Number.isInteger(Number(filters.deduction)) ||
      Number(filters.deduction) < 0
    ) {
      setError("Absent deduction must be a non-negative whole number.");
      return;
    }
    if (filters.scope === "only_searched_sector" && !filters.sector) {
      setError("Select a sector for selected-sector attendance.");
      return;
    }
    setQuery((current) => ({
      ...current,
      enabled: true,
      page: 1,
      filters: { ...filters },
    }));
  }
  const csv = useMemo(
    () =>
      report.rows.map((row) =>
        Object.fromEntries(
          pdf.map((column) => [column.label, column.lines(row).join(" · ")])
        )
      ),
    [report.rows, pdf]
  );
  const summarySections = useMemo(
    () => [
      {
        title: "Report period",
        columns: 4,
        compact: true,
        fields: [
          { label: "From date", value: dateLabel(report.filters.start) },
          { label: "To date", value: dateLabel(report.filters.end) },
          {
            label: "Working days",
            value: value(report.meta.working_days_in_range),
          },
          {
            label: "Sector",
            value:
              choices.sectors.find((row) => row.value === report.filters.sector)
                ?.label || "All sectors",
          },
        ],
      },
      {
        title: "Displayed page totals",
        columns: 4,
        compact: true,
        fields: [
          { label: "Present", value: totals.present },
          { label: "Absent", value: totals.absent },
          { label: "Available leave", value: totals.available },
          ...(salaryType
            ? [
                {
                  label: "Increment salary total",
                  value: money(totals.salary),
                },
                { label: "Leave amount total", value: money(totals.amount) },
              ]
            : []),
        ],
      },
    ],
    [report, choices.sectors, totals, salaryType]
  );
  return (
    <div className="circular-workspace employee-workspace total-summary-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>TOTAL ATTENDANCE SUMMARY</h1>
          <p>
            Review employee attendance, duty and leave balances for a selected
            period.
          </p>
        </div>
      </header>
      <AttendanceSummaryFilters
        fields={fields}
        loading={loading}
        syncing={syncing}
        onSearch={search}
        onReset={() => {
          const next = defaults();
          setFilters(next);
          setQuery((current) => ({ ...current, enabled: false, filters: next, page: 1 }));
          setReport({ rows: [], meta: {}, total: 0, filters: { ...next } });
          setLoading(false);
          setError("");
        }}
        onRefresh={refresh}
        csv={csv}
        canSync={canSync}
        onSync={syncLeave}
        canPrint={canPrint}
        print={print}
        onTogglePrint={() => setPrint((current) => !current)}
        choiceError={choiceError}
        onRetryChoices={() => setChoiceRetry((current) => current + 1)}
        error={error}
        report={report}
        page={query.page}
      />
      <AttendanceSummaryReportView
        print={print}
        reduced={reduced}
        canPrint={canPrint}
        pdf={pdf}
        report={report}
        dutyDateSections={dutyDateSections}
        summarySections={summarySections}
        employeeLabel={employeeLabel}
        columns={columns}
        loading={loading}
        query={query}
        onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
        onRowsPerPageChange={(limit) =>
          setQuery((current) => ({ ...current, page: 1, limit }))
        }
        totals={totals}
      />
      <AttendanceSummaryDialog
        row={view}
        onClose={() => setView(null)}
        columns={pdf}
        canPrint={canPrint}
        summarySections={summarySections.slice(0, 1)}
        dutyDateSections={dutyDateSections}
      />
    </div>
  );
}
