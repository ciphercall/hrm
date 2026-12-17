import React, { Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Loading from "@/components/Loading";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CircularExpandedDetails from "@/components/encaps/circulars/CircularExpandedDetails";
import { PDF_COLUMNS, PDF_DETAIL_FIELDS } from "./circularReportFields";

const TablePdfViewer = React.lazy(
  () => import("@/components/ui/TablePdfViewer")
);

// Circular summary metrics table-এ এবং matching records PDF view-এ দেখায়।
export default function CircularResults({ model, reduced }) {
  return (
    <div className="space-y-2">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={model.showPrintViewer ? "print-viewer" : "circular-table"}
          initial={{ opacity: 0, y: reduced ? 0 : 12 }}
          animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
          exit={{ opacity: 0, y: reduced ? 0 : -8, pointerEvents: "none" }}
          transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
        >
          {model.showPrintViewer ? (
            <Renderer permissions={[permissions.circular.print]}>
              <Suspense fallback={<Loading />}>
                <TablePdfViewer
                  filename="circular-report.pdf"
                  title="Circular Report"
                  columns={PDF_COLUMNS}
                  data={model.data}
                  totalRows={model.totalRows}
                  detailFields={PDF_DETAIL_FIELDS}
                />
              </Suspense>
            </Renderer>
          ) : (
            <GlobalTable
              title="Circular Overview"
              getRowLabel={(row) =>
                (row.cName || "Circular") + " · " + (row.cId || "#" + row.id)
              }
              columns={model.columns}
              summary={
                <div className="circular-summary">
                  <span>
                    <strong>{model.data.length}</strong> Circulars
                  </span>
                  <span>
                    <strong>
                      {
                        model.data.filter(
                          (row) =>
                            row.status?.status?.toLowerCase() === "published"
                        ).length
                      }
                    </strong>{" "}
                    Published
                  </span>
                  <span>
                    <strong>
                      {model.data.reduce(
                        (sum, row) => sum + (Number(row.vacancy) || 0),
                        0
                      )}
                    </strong>{" "}
                    Openings
                  </span>
                  <span className="circular-summary-scope">On this page</span>
                </div>
              }
              data={model.data}
              loading={model.loading}
              totalRows={model.totalRows}
              showColumnTotals
              currentPage={model.currentPage}
              rowsPerPage={model.rowsPerPage}
              onPageChange={model.handlePageChange}
              onRowsPerPageChange={model.handleRowsPerPageChange}
              expandableRowsComponent={CircularExpandedDetails}
              emptyMessage="No circulars found. Try adjusting your search filters."
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
