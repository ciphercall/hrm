import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import { payrollIndexDetailFields, payrollName } from "../payrollFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Print report এবং paginated table-এর মধ্যে একই animated area-তে বদলায়।
export default function PayrollIndexResults({
  print,
  rows,
  columns,
  loading,
  query,
  page,
  setPage,
  limit,
  setLimit,
  total,
  pdfColumns,
}) {
  const reduced = useReducedMotion();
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
          <Renderer permissions={[permissions.payroll.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Payroll Report"
                filename="payrolls.pdf"
                columns={pdfColumns}
                data={rows}
                totalRows={total}
                detailFields={payrollIndexDetailFields}
                maxDetailColumns={4}
                detailLayout="inline"
                getRowLabel={payrollName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <div className="payroll-index-table">
            <GlobalTable
              showColumnTotals
              key={JSON.stringify(query)}
              title="Payroll Overview"
              columns={columns}
              data={rows}
              loading={loading}
              totalRows={total}
              currentPage={page}
              rowsPerPage={limit}
              onPageChange={setPage}
              onRowsPerPageChange={(size) => {
                setLimit(size);
                setPage(1);
              }}
              description="Totals and print cover the displayed page."
              getRowLabel={payrollName}
              summary={
                <>
                  <span>
                    <strong>{rows.length}</strong> Payrolls
                  </span>
                  <span>
                    <strong>
                      {
                        rows.filter(
                          (row) =>
                            String(row.status).toLowerCase() === "approved"
                        ).length
                      }
                    </strong>{" "}
                    Approved
                  </span>
                </>
              }
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
