import React, { Suspense } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { detailFields, employeeName, pdfColumns } from "../facilityFields";
import { employeeFacilityContent } from "../config/content";
import EmployeeFacilityExpandedDetails from "./EmployeeFacilityExpandedDetails";

const TablePdfViewer = React.lazy(
  () => import("@/components/ui/TablePdfViewer")
);

/** Table ও print view-এর মধ্যে বিদ্যমান transition বজায় রেখে ফলাফল দেখায়। */
export default function EmployeeFacilityResults({
  print,
  rows,
  total,
  loading,
  columns,
  query,
  setQuery,
}) {
  const reducedMotion = useReducedMotion();
  const approved = rows.filter(
    (row) => row.status?.toLowerCase() === "approved"
  ).length;
  const authorized = rows.filter(
    (row) => row.status?.toLowerCase() === "authorized"
  ).length;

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
          <Renderer permissions={[permissions.employeeFacility.print]}>
            <Suspense
              fallback={
                <p role="status">{employeeFacilityContent.printLoading}</p>
              }
            >
              <TablePdfViewer
                title={employeeFacilityContent.printTitle}
                filename={employeeFacilityContent.printFilename}
                columns={pdfColumns}
                data={rows.map((row, index) => ({
                  ...row,
                  serialNumber: index + 1,
                }))}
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
            title={employeeFacilityContent.overviewTitle}
            columns={columns}
            data={rows}
            loading={loading}
            totalRows={total}
            currentPage={query.page}
            rowsPerPage={query.limit}
            onPageChange={(page) =>
              setQuery((current) => ({ ...current, page }))
            }
            onRowsPerPageChange={(limit) =>
              setQuery((current) => ({ ...current, limit, page: 1 }))
            }
            expandableRowsComponent={EmployeeFacilityExpandedDetails}
            getRowLabel={employeeName}
            emptyMessage={employeeFacilityContent.empty}
            summary={
              <div className="circular-summary">
                <span>
                  <strong>{rows.length}</strong>{" "}
                  {employeeFacilityContent.columns.facilities}
                </span>
                <span>
                  <strong>{approved}</strong>{" "}
                  {employeeFacilityContent.columns.approved}
                </span>
                <span>
                  <strong>{authorized}</strong>{" "}
                  {employeeFacilityContent.columns.authorized}
                </span>
                <span className="circular-summary-scope">
                  {employeeFacilityContent.columns.onPage}
                </span>
              </div>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
