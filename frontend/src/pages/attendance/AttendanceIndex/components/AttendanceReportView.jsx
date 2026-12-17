import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Attendance index-এর list ও print viewer-কে একই transition container-এ দেখায়।
export default function AttendanceReportView({
  print,
  reduced,
  report,
  loading,
  query,
  pdfColumns,
  recordLabel,
  columns,
  onPageChange,
  onRowsPerPageChange,
  printPermission,
  summary,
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
          <Renderer permissions={[printPermission]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Attendance Report"
                filename="attendances.pdf"
                columns={pdfColumns}
                data={report.rows}
                totalRows={report.total}
                getRowLabel={recordLabel}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={report.key}
            horizontalEdgeControl
            title="Attendance Overview"
            columns={columns}
            data={report.rows}
            loading={loading}
            totalRows={report.total}
            currentPage={query.page}
            rowsPerPage={query.limit}
            rowsPerPageOptions={[30, 50, 100, 150]}
            onPageChange={onPageChange}
            onRowsPerPageChange={onRowsPerPageChange}
            getRowLabel={recordLabel}
            summary={summary}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
