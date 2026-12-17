import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import {
  employeeName,
  pdfColumns,
  monetaryTotal,
  money,
} from "../punishmentFields";
import { punishmentPrintSections } from "./PunishmentControls";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Print summary অথবা punishment table-এ approval ও monetary totals দেখায়।
export default function PunishmentResults({ print, model, columns }) {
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
          <Renderer permissions={[permissions.punishment.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Punishment Report"
                filename="punishments.pdf"
                columns={pdfColumns}
                data={rows}
                getRowLabel={employeeName}
                summarySections={punishmentPrintSections(
                  model.query,
                  model.employees
                )}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(model.query)}
            title="Punishment Overview"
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
                  <strong>{money(monetaryTotal(rows))}</strong> Monetary amount
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
