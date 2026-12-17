import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import { fundName } from "../providentFundFields";
import { ProvidentFundExpanded } from "./ProvidentFundIndexColumns";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Print preview এবং interactive table-কে একই result region-এ বদলায়।
export default function ProvidentFundIndexResults({
  print,
  rows,
  columns,
  loading,
  query,
  pdfColumns,
  detailFields,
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
          <Renderer permissions={[permissions.providentFund.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Provident Fund Report"
                filename="provident-funds.pdf"
                columns={pdfColumns}
                data={rows}
                detailFields={detailFields}
                getRowLabel={fundName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(query)}
            title="Provident Fund Overview"
            columns={columns}
            data={rows}
            loading={loading}
            expandableRowsComponent={(props) => (
              <ProvidentFundExpanded {...props} detailFields={detailFields} />
            )}
            getRowLabel={fundName}
            summary={
              <>
                <span>
                  <strong>{rows.length}</strong> Provident Funds
                </span>
                <span>
                  <strong>
                    {
                      rows.filter(
                        (row) => String(row.status).toLowerCase() === "approved"
                      ).length
                    }
                  </strong>{" "}
                  Approved
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
