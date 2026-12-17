import { lazy, Suspense } from "react";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TeamAttendanceDaily from "./TeamAttendanceDaily";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Applied query অনুযায়ী summary table অথবা নির্বাচিত scope-এর print report দেখায়।
export default function TeamAttendanceReport({
  print,
  reduced,
  mode,
  setMode,
  scope,
  setScope,
  printLoading,
  printError,
  onRetryPrint,
  printData,
  summaryPdfColumns,
  dailyPdfColumns,
  dailyDetailFields,
  employeeLabel,
  sections,
  effective,
  dateLabel,
  columns,
  result,
  applied,
  loading,
  onPageChange,
  onRowsPerPageChange,
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={print ? "print" : "table"}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? undefined : { opacity: 0, y: -6 }}
        transition={{ duration: 0.18 }}
      >
        {print ? (
          <>
            <div className="team-print-options">
              <label>
                Print content{" "}
                <SearchableNativeSelect
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                >
                  <option value="summary">Summary</option>
                  <option value="daily">Daily detail</option>
                </SearchableNativeSelect>
              </label>
              <label>
                Print scope{" "}
                <SearchableNativeSelect
                  value={scope}
                  onChange={(event) => setScope(event.target.value)}
                >
                  <option value="page">Current page</option>
                  <option value="all">All filtered employees</option>
                </SearchableNativeSelect>
              </label>
            </div>
            {printLoading ? (
              <div role="status" className="employee-form-skeleton">
                Loading employees for print…
                {Array.from({ length: 4 }, (_, index) => (
                  <span key={index} />
                ))}
              </div>
            ) : printError ? (
              <div role="alert" className="employee-error">
                {printError}
                <button type="button" onClick={onRetryPrint}>
                  Retry print
                </button>
              </div>
            ) : (
              <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
                <Viewer
                  key={`${mode}-${scope}`}
                  title={
                    mode === "summary"
                      ? "Team Attendance Summary"
                      : "Employee Daily Attendance"
                  }
                  filename="employee-attendance-details.pdf"
                  columns={
                    mode === "summary" ? summaryPdfColumns : dailyPdfColumns
                  }
                  data={printData}
                  totalRows={printData.length}
                  detailFields={mode === "daily" ? dailyDetailFields : []}
                  maxDetailColumns={4}
                  getRowLabel={employeeLabel}
                  summarySections={sections}
                />
              </Suspense>
            )}
          </>
        ) : (
          <div className="team-summary-table">
            <GlobalTable
              showColumnTotals
              title="Employee Attendance Overview"
              description={
                effective
                  ? `${effective.sectorLabel} · ${dateLabel(effective.dateFrom)} – ${dateLabel(effective.dateTo)} · Totals below cover the displayed page.`
                  : "Choose filters and click Search to load attendance."
              }
              columns={columns}
              data={result.rows}
              totalRows={result.total}
              currentPage={result.page}
              rowsPerPage={result.limit}
              rowsPerPageOptions={[50, 100, 200, 500]}
              onPageChange={onPageChange}
              onRowsPerPageChange={onRowsPerPageChange}
              loading={loading}
              expandableRowsComponent={TeamAttendanceDaily}
              getRowLabel={employeeLabel}
              emptyMessage={
                applied
                  ? "No employees match the applied filter."
                  : "Choose filters and click Search to load attendance."
              }
              summary={
                <>
                  {[
                    ["Employees", result.rows.length],
                    ["Present", "presentCount"],
                    ["Absent", "absentCount"],
                    ["Leave", "leaveCount"],
                    ["Holiday", "holidayCount"],
                  ].map(([label, key]) => (
                    <span key={label}>
                      <strong>
                        {typeof key === "number"
                          ? key
                          : result.rows.reduce(
                              (sum, row) =>
                                sum + (Number(row.summary?.[key]) || 0),
                              0
                            )}
                      </strong>{" "}
                      {label}
                    </span>
                  ))}
                </>
              }
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
