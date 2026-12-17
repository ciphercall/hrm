import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import {
  value,
  dateLabel,
  sectorName,
  shiftName,
  recordLabel,
  attendanceSummarySections,
} from "../../attendanceFields";
import AttendanceDetailSection from "./AttendanceDetailSection";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Attendance record-এর profile, error, table এবং print view এক জায়গায় দেখায়।
export default function AttendanceDetailsContent({
  id,
  row,
  loading,
  error,
  onRetry,
  leaveError,
  onRetryLeave,
  zkError,
  onRetryZk,
  print,
  onTogglePrint,
  pdf,
  employees,
  columns,
  reduced,
}) {
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>Attendance details</h1>
          <p>Employee attendance, working times and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/attendance">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.attendance.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={!row || loading}
              onClick={onTogglePrint}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
          <Renderer permissions={[permissions.attendance.update]}>
            <Link
              className="employee-button primary"
              to={`/attendance/${id}/update`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading attendance details…
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : (
        row && (
          <>
            <section className="employee-profile">
              <span className="employee-eyebrow">ATTENDANCE #{row.id}</span>
              <div>
                <h2>{value(sectorName(row))}</h2>
                <p>
                  {value(shiftName(row))} · {dateLabel(row.date)}
                </p>
              </div>
              <span className="employee-status">{value(row.status)}</span>
            </section>
            <div className="employee-detail-grid">
              <AttendanceDetailSection
                title="Attendance summary"
                fields={[
                  ["Present", row.presentCount],
                  ["Absent", row.absentCount],
                  ["Leave", row.leaveCount],
                  ["Holiday", row.holidayCount],
                ]}
              />
              <AttendanceDetailSection
                title="Schedule & approval"
                fields={[
                  ["Date", dateLabel(row.date)],
                  ["Shift", shiftName(row)],
                  ["Created by", row.crBy],
                  ["Approved by", row.appBy],
                ]}
              />
            </div>
            {leaveError && (
              <div role="alert" className="employee-error">
                {leaveError}
                <button type="button" onClick={onRetryLeave}>
                  Retry leave names
                </button>
              </div>
            )}
            {zkError && (
              <div className="attendance-write-banner is-warning">
                <span className="attendance-write-banner-icon">
                  <Icon icon="heroicons:exclamation-triangle" />
                </span>
                <div className="attendance-write-banner-body">
                  <strong>ZKTeco punch details are unavailable.</strong>
                  <p>{zkError} The saved times are still shown below.</p>
                </div>
                <button type="button" onClick={onRetryZk}>
                  Retry
                </button>
              </div>
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                className="attendance-print-spacing"
                key={print ? "print" : "table"}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {print ? (
                  <Renderer permissions={[permissions.attendance.print]}>
                    <Suspense
                      fallback={<p role="status">Preparing print viewer…</p>}
                    >
                      <TablePdfViewer
                        title={`Attendance · ${recordLabel(row)}`}
                        filename={`attendance-${id}.pdf`}
                        columns={pdf}
                        summarySections={attendanceSummarySections(row)}
                        data={employees}
                        getRowLabel={(employee) => employee.empName}
                      />
                    </Suspense>
                  </Renderer>
                ) : (
                  <GlobalTable
                    title="Employee attendance"
                    columns={columns}
                    data={employees}
                    getRowLabel={(employee) => employee.empName}
                    horizontalEdgeControl
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </>
        )
      )}
    </div>
  );
}
