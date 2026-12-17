import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { detailFields, pdfColumns, money } from "../probationFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Expand row-তে employee-এর অতিরিক্ত service ও remarks দেখায়।
function Expanded({ data }) {
  return (
    <div className="increment-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}

// Proposal table এবং একই page-এর PDF report render করে।
export default function ProbationResults({
  print,
  rows,
  pagination,
  summarySections,
  columns,
  loading,
  query,
  setPage,
  limit,
  setLimit,
  sum,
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
          <Renderer permissions={[permissions.incrementProbation.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Probation Increment Summary"
                filename="probation-increments.pdf"
                columns={pdfColumns}
                data={rows}
                totalRows={pagination.total}
                detailFields={detailFields}
                getRowLabel={(row) => row.nameWithCode}
                summarySections={summarySections}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            title="Eligible Employees"
            description="Proposals stay available while you change pages or refresh. Totals below cover the displayed page."
            columns={columns}
            data={rows}
            loading={loading}
            totalRows={pagination.total}
            currentPage={pagination.page}
            rowsPerPage={limit}
            rowsPerPageOptions={[50, 100, 150, 200]}
            onPageChange={setPage}
            onRowsPerPageChange={(size) => {
              setLimit(size);
              setPage(1);
            }}
            expandableRowsComponent={Expanded}
            getRowLabel={(row) => row.nameWithCode}
            emptyMessage={
              query
                ? "No eligible employees found."
                : "Select the eligibility filters and search to load employees."
            }
            summary={
              <>
                <span>
                  <strong>{rows.length}</strong> On this page
                </span>
                <span>
                  <strong>{money(sum.joining)}</strong> Joining salary
                </span>
                <span>
                  <strong>{money(sum.proposal)}</strong> Proposals
                </span>
                <span>
                  <strong>{money(sum.salary)}</strong> New salary
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
