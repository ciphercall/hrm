import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// একই report data-কে print view অথবা paginated table হিসেবে দেখায়।
export default function AttendanceSummaryReportView({
  print,
  reduced,
  canPrint,
  pdf,
  report,
  dutyDateSections,
  summarySections,
  employeeLabel,
  columns,
  loading,
  query,
  onPageChange,
  onRowsPerPageChange,
  totals,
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
                title="Total Attendance Summary"
                filename="total-attendance-summary.pdf"
                columns={pdf}
                data={report.rows}
                totalRows={report.total}
                recordSections={dutyDateSections}
                summarySections={summarySections}
                getRowLabel={employeeLabel}
              />
            </Suspense>
          )
        ) : (
          <GlobalTable
            showColumnTotals
            title="Attendance Overview"
            columns={columns}
            data={report.rows}
            totalRows={report.total}
            loading={loading}
            currentPage={query.page}
            rowsPerPage={query.limit}
            onPageChange={onPageChange}
            onRowsPerPageChange={onRowsPerPageChange}
            getRowLabel={employeeLabel}
            summary={
              <>
                <span>
                  <strong>{report.rows.length}</strong> Employees on this page
                </span>
                <span>
                  <strong>{totals.present}</strong> Present
                </span>
                <span>
                  <strong>{totals.absent}</strong> Absent
                </span>
                <span>
                  <strong>{totals.available}</strong> Available leave
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
