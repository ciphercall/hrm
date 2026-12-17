import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import AttendanceService from "@/services/AttendanceService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import { value, dateLabel } from "../attendanceFields";
import {
  defaults,
  attendanceKey,
  normalizeAttendance,
  typeLabel,
  summaryFields,
  pdfColumns,
} from "../employeeCountFields";

// employee attendance count-এর filters, choices, report এবং print data পরিচালনা করে।
export default function useGetAttendanceSummary(initialPrint = false) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState(() => {
    const next = defaults();
    if (initialPrint) {
      next.employee = params.get("selectedEmployeeId") || "";
      next.start = params.get("startDate") || "";
      next.end = params.get("endDate") || next.end;
    }
    return next;
  });
  const [query, setQuery] = useState(() =>
    initialPrint ? { ...filters } : null
  );
  const [report, setReport] = useState(() => ({
    ...normalizeAttendance([]),
    filters: { ...filters },
    key: "initial",
  }));
  const [employees, setEmployees] = useState([]);
  const [choiceLoading, setChoiceLoading] = useState(true);
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const [loading, setLoading] = useState(initialPrint);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(initialPrint);
  const reduced = useReducedMotion();

  // employee filter-এর unique option আনে এবং failure হলে retry error দেখায়।
  useEffect(() => {
    let active = true;
    setChoiceLoading(true);
    new EmployeeFacilityService()
      .getEmpCountList()
      .then((rows) => {
        if (!active) return;
        const unique = new Map(
          (rows || []).map((row) => [
            String(row.employeeId),
            {
              value: String(row.employeeId),
              label: [row.empId, row.employeeName].filter(Boolean).join(" · "),
            },
          ])
        );
        setEmployees([...unique.values()]);
        setChoiceError("");
      })
      .catch(() => {
        if (active)
          setChoiceError("Unable to load employee choices. Please retry.");
      })
      .finally(() => {
        if (active) setChoiceLoading(false);
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // valid query থাকলে matching attendance count আনে; cleanup-এ fetch abort করে।
  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    if (!query.end || (query.start && query.start > query.end)) {
      setError("Choose a valid From date and To date.");
      setLoading(false);
      return undefined;
    }
    new AttendanceService()
      .getAttSummery(
        {
          employeeId: query.employee || null,
          start_date: query.start,
          end_date: query.end,
        },
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted)
          setReport({
            ...normalizeAttendance(data),
            filters: { ...query },
            key: JSON.stringify(query),
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load employee attendance. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  // current query পুনরায় সেট করে refresh/retry request trigger করে।
  const refresh = useCallback(
    () => setQuery((current) => (current ? { ...current } : null)),
    []
  );

  // end date এবং date range validate করে report query প্রয়োগ করে।
  function search() {
    if (!filters.end || (filters.start && filters.start > filters.end)) {
      setError("From date must be before or equal to To date.");
      return;
    }
    setQuery({ ...filters });
  }

  // reset report করলে initial filters, empty results ও print state ফিরিয়ে আনে।
  function reset() {
    const next = defaults();
    setFilters(next);
    setQuery(null);
    setReport({ ...normalizeAttendance([]), filters: next, key: "initial" });
    setError("");
    setLoading(false);
    setPrint(false);
  }

  // employee, start/end date filter input-গুলো বানায়।
  const fields = [
    {
      key: "employee",
      label: "Employee",
      type: "select",
      options: employees,
      placeholder: choiceLoading ? "Loading employees…" : "All employees",
    },
    { key: "start", label: "From date", type: "date", max: filters.end },
    { key: "end", label: "To date", type: "date", min: filters.start },
  ].map((field) => ({
    ...field,
    value: filters[field.key],
    onChange: (input) =>
      setFilters((current) => ({ ...current, [field.key]: input })),
  }));

  // report rows-এর table columns এবং CSV export values তৈরি করে।
  const columns = useMemo(
    () => [
      {
        name: "Employee",
        width: "170px",
        minWidth: "170px",
        sortable: true,
        selector: (row) => row.employeeName,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{row.employeeName}</strong>
            {row.employeeCode && <small>{row.employeeCode}</small>}
          </div>
        ),
      },
      {
        name: "Sector",
        width: "170px",
        minWidth: "170px",
        sortable: true,
        selector: (row) => row.sectorName,
        cell: (row) => <strong>{value(row.sectorName)}</strong>,
      },
      {
        name: "Date / Day",
        width: "140px",
        minWidth: "140px",
        sortable: true,
        selector: (row) => row.date,
        cell: (row) => <strong>{dateLabel(row.date)}</strong>,
      },
      {
        name: "Attendance totals",
        width: "560px",
        minWidth: "560px",
        selector: (row) =>
          summaryFields
            .map((field) => `${field.label}: ${field.value(row)}`)
            .join(" | "),
        cell: (row) => (
          <div className="employee-count-record-totals">
            {summaryFields
              .map((field) => `${field.label}: ${field.value(row)}`)
              .join(" | ")}
          </div>
        ),
      },
      {
        name: "Attendance",
        width: "120px",
        minWidth: "120px",
        sortable: true,
        selector: (row) => row.attendanceType,
        cell: (row) => (
          <div className="attendance-counts">
            <span data-type={attendanceKey(row.attendanceType)}>
              {typeLabel(row.attendanceType)}
            </span>
          </div>
        ),
      },
    ],
    []
  );
  const csv = useMemo(
    () =>
      report.rows.map((row) =>
        Object.fromEntries(
          pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ])
        )
      ),
    [report.rows]
  );

  // report period ও aggregate attendance total-কে print summary বানায়।
  const summarySections = useMemo(
    () => [
      {
        title: "Report period",
        columns: 4,
        compact: true,
        fields: [
          {
            label: "Employee",
            value: report.filters.employee
              ? employees.find((row) => row.value === report.filters.employee)
                  ?.label ||
                report.employees[0]?.employeeName ||
                report.filters.employee
              : "All employees",
          },
          {
            label: "From date",
            value: report.filters.start
              ? dateLabel(report.filters.start)
              : "All available dates",
          },
          { label: "To date", value: dateLabel(report.filters.end) },
          { label: "Employees", value: report.employees.length },
        ],
      },
      {
        title: "Attendance totals",
        columns: 5,
        compact: true,
        fields: [
          { label: "Present", value: report.totals.present },
          { label: "Absent", value: report.totals.absent },
          { label: "Leave", value: report.totals.leave },
          { label: "Holiday", value: report.totals.holiday },
          { label: "Empty / Invalid", value: report.totals.invalid },
        ],
      },
    ],
    [report, employees]
  );

  return {
    filters,
    setFilters,
    query,
    setQuery,
    report,
    employees,
    choiceLoading,
    choiceError,
    setChoiceRetry,
    loading,
    error,
    setError,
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
  };
}
