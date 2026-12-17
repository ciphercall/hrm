import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import AttendanceActionMenu from "@/components/encaps/attendance/AttendanceActionMenu";
import AttendanceReportView from "./AttendanceIndex/components/AttendanceReportView";
import UpdateAttendanceStatusModal from "@/components/encaps/attendance/UpdateAttendanceStatusModal";
import useAttendanceIndex from "./hooks/useAttendanceIndex";
import {
  recordLabel,
  value,
  sectorName,
  shiftName,
  dateLabel,
  totalEmployees,
  pdfColumns,
} from "./attendanceFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/Attendance.css";

// attendance records-এর table column, status update ও row action সাজায়।
function useAttendanceColumns(refresh) {
  return useMemo(
    () => [
      {
        name: "Sector & Shift",
        width: "22%",
        sortable: true,
        selector: sectorName,
        cell: (row) => (
          <div className="employee-cell attendance-assignment-cell">
            <strong>{value(sectorName(row))}</strong>
            <small>{value(shiftName(row))}</small>
            <small>Attendance #{row.id}</small>
          </div>
        ),
      },
      {
        name: "Date",
        width: "12%",
        sortable: true,
        selector: (row) => row.date,
        cell: (row) => <strong>{dateLabel(row.date)}</strong>,
      },
      {
        total: {
          Present: "presentCount",
          Absent: "absentCount",
          Leave: "leaveCount",
          Holiday: "holidayCount",
        },
        name: "Attendance",
        width: "35%",
        cell: (row) => (
          <div className="attendance-counts">
            {[
              ["presentCount", "Present"],
              ["absentCount", "Absent"],
              ["leaveCount", "Leave"],
              ["holidayCount", "Holiday"],
            ].map(([key, label]) => (
              <span key={key} data-type={label.toLowerCase()}>
                <strong>{value(row[key])}</strong>
                {label}
              </span>
            ))}
            {row.punchCount != null && (
              // Punch-backed headcount for the day: the count above only knows
              // what the sheet says, and a mobile-only day can leave it at zero.
              <span data-type="punched">
                <strong>{row.punchCount}</strong>
                Punched
              </span>
            )}
          </div>
        ),
      },
      {
        total: true,
        name: "Employees",
        width: "8%",
        sortable: true,
        selector: totalEmployees,
        cell: (row) => <strong>{totalEmployees(row)}</strong>,
      },
      {
        name: "Status / Owner",
        width: "18%",
        cell: (row) => (
          <div className="employee-cell">
            <div
              className="global-table-status"
              data-status={String(row.status || "").toLowerCase()}
            >
              <Renderer
                permissions={[permissions.attendance.approved]}
                status={row.status}
              >
                <UpdateAttendanceStatusModal
                  details={row}
                  label={row.status}
                  onSuccess={refresh}
                />
              </Renderer>
            </div>
            <small>By {value(row.crBy)}</small>
            <small>Approved by {value(row.appBy)}</small>
          </div>
        ),
      },
      {
        name: "Actions",
        width: "5%",
        cell: (row) => <AttendanceActionMenu row={row} onSuccess={refresh} />,
      },
    ],
    [refresh]
  );
}

// attendance overview page-এর filters, paginated table, export ও print state render করে।
export default function AttendanceIndex({ initialPrint = false }) {
  const state = useAttendanceIndex(initialPrint);
  const {
    filters,
    setFilters,
    query,
    setQuery,
    report,
    loading,
    error,
    setError,
    print,
    setPrint,
    choices,
    choiceError,
    setChoiceRetry,
    refresh,
    search,
    reset,
    csv,
  } = state;
  const reduced = useReducedMotion();
  const columns = useAttendanceColumns(refresh);

  // dependent shift choices-কে নির্বাচিত sector অনুসারে সীমিত করে।
  const fields = [
    ["sector", "Sector", "select", choices.sectors],
    [
      "shift",
      "Shift",
      "select",
      choices.shifts.filter(
        (row) => !filters.sector || row.sectorId === filters.sector
      ),
    ],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder: `All ${label.toLowerCase()}s`,
    min: key === "end" ? filters.start : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({
        ...current,
        [key]: input,
        ...(key === "sector" ? { shift: "" } : {}),
      })),
  }));

  return (
    <div className="circular-workspace employee-workspace attendance-index-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>ATTENDANCE</h1>
          <p>Review daily attendance by sector and shift.</p>
        </div>
        <Renderer permissions={[permissions.attendance.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/attendance-write"
          >
            <Icon icon="heroicons:plus" />
            Add attendance
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find attendance"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.attendance.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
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
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <AttendanceReportView
        print={print}
        reduced={reduced}
        report={report}
        loading={loading}
        query={query}
        pdfColumns={pdfColumns}
        recordLabel={recordLabel}
        columns={columns}
        printPermission={permissions.attendance.print}
        onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
        onRowsPerPageChange={(limit) =>
          setQuery((current) => ({ ...current, page: 1, limit }))
        }
        summary={
          <>
            <span>
              <strong>{report.rows.length}</strong> Records on this page
            </span>
            <span>
              <strong>
                {
                  report.rows.filter(
                    (row) => String(row.status).toLowerCase() === "approved"
                  ).length
                }
              </strong>{" "}
              Approved
            </span>
          </>
        }
      />
    </div>
  );
}
