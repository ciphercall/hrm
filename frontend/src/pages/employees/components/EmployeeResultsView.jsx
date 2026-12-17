import React, { lazy, Suspense, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { employeeContent } from "../config/content";
import { employeeName, detailFields, pdfColumns } from "../employeeFields";
import EmployeeTableColumns from "./employeeTableColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

/** ফলাফল হিসেবে print report অথবা paginated employee table দেখায়। */
export default function EmployeeResultsView({
  print,
  reducedMotion,
  employees,
  total,
  loading,
  page,
  onPageChange,
  onRefresh,
}) {
  // Refresh callback বদলালে table action callback-সহ columns নতুন করে তৈরি করে।
  const columns = useMemo(() => EmployeeTableColumns(onRefresh), [onRefresh]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={print ? "print" : "table"}
        initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
        transition={{ duration: reducedMotion ? 0 : 0.22 }}
      >
        {/* Print permission থাকলেই PDF viewer; অন্য mode-এ expandable index table। */}
        {print ? (
          <Renderer permissions={[permissions.employee.print]}>
            <Suspense
              fallback={<p role="status">{employeeContent.loadingPrint}</p>}
            >
              <TablePdfViewer
                title={employeeContent.printTitle}
                filename={employeeContent.printFilename}
                columns={pdfColumns}
                data={employees}
                totalRows={total}
                detailFields={detailFields}
                maxDetailColumns={detailFields.length}
                getRowLabel={employeeName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            title={employeeContent.overviewTitle}
            columns={columns}
            data={employees}
            loading={loading}
            totalRows={total}
            currentPage={page}
            rowsPerPage={50}
            rowsPerPageOptions={[50]}
            onPageChange={onPageChange}
            emptyMessage={employeeContent.noResults}
            summary={
              <div className="circular-summary">
                <span>
                  <strong>{employees.length}</strong>{" "}
                  {employeeContent.summaryEmployees}
                </span>
                <span>
                  <strong>
                    {
                      employees.filter(
                        (row) => row.status?.toLowerCase() === "approved"
                      ).length
                    }
                  </strong>{" "}
                  {employeeContent.summaryApproved}
                </span>
                <span className="circular-summary-scope">
                  {employeeContent.onThisPage}
                </span>
              </div>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
