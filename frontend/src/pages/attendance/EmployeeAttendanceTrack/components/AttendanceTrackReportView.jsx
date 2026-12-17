import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Employee attendance tracking-এর table ও print output দেখায়।
export default function AttendanceTrackReportView({
  print,
  reduced,
  canPrint,
  report,
  loading,
  choiceLoading,
  query,
  pdfColumns,
  summarySections,
  columns,
  count,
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
          canPrint && (
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Employee Attendance Track"
                filename="employee-attendance-track.pdf"
                columns={pdfColumns}
                data={report.rows}
                summarySections={summarySections}
                getRowLabel={onRowLabel}
              />
            </Suspense>
          )
        ) : (
          <GlobalTable
            showColumnTotals
            key={report.key}
            title="Attendance Tracking Overview"
            columns={columns}
            data={report.rows}
            loading={loading || (!query && choiceLoading)}
            getRowLabel={onRowLabel}
            emptyMessage={
              query
                ? "No attendance records found."
                : "Select a sector, employee and period, then click Search."
            }
            summary={
              <>
                {[
                  ["present", "Present"],
                  ["absent", "Absent"],
                  ["leave", "Leave"],
                  ["holiday", "Holiday"],
                  ["invalid", "Not recorded / Invalid"],
                ].map(([key, label]) => (
                  <span
                    key={key}
                    className="employee-count-total"
                    data-type={key}
                  >
                    <strong>{count[key]}</strong> {label}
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
