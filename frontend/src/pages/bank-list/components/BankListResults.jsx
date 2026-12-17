import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import { employeeName, pdfColumns } from "../bankFields";
import { bankPrintSections } from "./BankListControls";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Bank accounts-ஐ print report அல்லது status summary உள்ள table-ஆக காட்டுகிறது।
export default function BankListResults({ print, model, columns }) {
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
          <Renderer permissions={[permissions.bankList.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Bank Account Report"
                filename="bank-accounts.pdf"
                columns={pdfColumns}
                data={model.rows}
                getRowLabel={employeeName}
                summarySections={bankPrintSections(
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
            title="Bank Account Overview"
            columns={columns}
            data={model.rows}
            loading={model.loading}
            getRowLabel={employeeName}
            summary={
              <>
                <span>
                  <strong>{model.rows.length}</strong> Accounts
                </span>
                <span>
                  <strong>
                    {
                      model.rows.filter(
                        (row) => String(row.status).toLowerCase() === "active"
                      ).length
                    }
                  </strong>{" "}
                  Active
                </span>
                <span>
                  <strong>
                    {
                      new Set(
                        model.rows.map((row) => row.bankName).filter(Boolean)
                      ).size
                    }
                  </strong>{" "}
                  Banks
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
