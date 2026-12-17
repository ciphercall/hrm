import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import { employeeName, pdfColumns } from "../terminationFields";
import { terminationPrintSections } from "./TerminationControls";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Termination report এবং approved/pending summary table দেখায়।
export default function TerminationResults({ print, model, columns }) {
  const reduced = useReducedMotion(),
    rows = model.rows;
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
          <Renderer permissions={[permissions.termination.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Termination Report"
                filename="terminations.pdf"
                columns={pdfColumns}
                data={rows}
                getRowLabel={employeeName}
                summarySections={terminationPrintSections(
                  model.query,
                  model.employees,
                  model.sectors
                )}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(model.query)}
            title="Termination Overview"
            columns={columns}
            data={rows}
            loading={model.loading}
            getRowLabel={employeeName}
            summary={
              <>
                <span>
                  <strong>{rows.length}</strong> Records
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
                <span>
                  <strong>
                    {
                      rows.filter(
                        (row) => String(row.status).toLowerCase() === "pending"
                      ).length
                    }
                  </strong>{" "}
                  Pending
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
