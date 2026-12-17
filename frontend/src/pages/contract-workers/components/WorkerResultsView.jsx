import React, { lazy, Suspense, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import workerTableColumns from "./workerTableColumns";
import { workerName, workerPdfColumns } from "../contractFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

export default function WorkerResultsView({
  print,
  reducedMotion,
  workers,
  total,
  loading,
  page,
  onPageChange,
  onRefresh,
}) {
  const columns = useMemo(() => workerTableColumns(onRefresh), [onRefresh]);
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={print ? "print" : "table"}
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
        transition={{ duration: reducedMotion ? 0 : 0.22 }}
      >
        {print ? (
          <Renderer permissions={[permissions.contractualWorker.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Contractual Worker Report"
                filename="contractual-worker-report.pdf"
                columns={workerPdfColumns}
                data={workers}
                totalRows={total}
                getRowLabel={workerName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            title="Contractual Worker Overview"
            description="Worker profiles, payment terms and approval status."
            columns={columns}
            data={workers}
            loading={loading}
            totalRows={total}
            currentPage={page}
            rowsPerPage={50}
            rowsPerPageOptions={[50]}
            onPageChange={onPageChange}
            getRowLabel={workerName}
            emptyMessage="No contractual workers found. Try adjusting your filters."
            summary={
              <div className="circular-summary">
                <span><strong>{total}</strong> Workers</span>
                <span>
                  <strong>{workers.filter((row) => row.status?.toLowerCase() === "approved" || row.status?.toLowerCase() === "active").length}</strong> Active / approved
                </span>
                <span className="circular-summary-scope">On this page</span>
              </div>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
