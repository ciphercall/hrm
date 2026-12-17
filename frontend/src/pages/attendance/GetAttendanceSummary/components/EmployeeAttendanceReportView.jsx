import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Employee attendance count-এর table এবং print view render করে।
export default function EmployeeAttendanceReportView({
  print,
  reduced,
  report,
  loading,
  choiceLoading,
  hasQuery,
  pdfColumns,
  summarySections,
  columns,
  onRowLabel,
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
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="Employee Attendance Count"
              filename="employee-attendance-count.pdf"
              columns={pdfColumns}
              data={report.rows}
              summarySections={summarySections}
              getRowLabel={onRowLabel}
            />
          </Suspense>
        ) : (
          <GlobalTable
            key={report.key}
            title="Attendance Overview"
            columns={columns}
            data={report.rows}
            loading={loading || (!hasQuery && choiceLoading)}
            getRowLabel={onRowLabel}
            emptyMessage={
              hasQuery
                ? "No attendance records found."
                : "Choose an employee or period and click Search."
            }
            summary={
              <>
                <span>
                  <strong>{report.employees.length}</strong> Employees
                </span>
                {[
                  ["present", "Present"],
                  ["absent", "Absent"],
                  ["leave", "Leave"],
                  ["holiday", "Holiday"],
                  ["invalid", "Empty / Invalid"],
                ].map(([key, label]) => (
                  <span
                    className="employee-count-total"
                    data-type={key}
                    key={key}
                  >
                    <strong>{report.totals[key]}</strong> {label}
                  </span>
                ))}
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
