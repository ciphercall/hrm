import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import { money, monthLabel, value } from "../payrollFields";
import { bankPdfColumns } from "../bankPayrollFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Applied filters/totals print summary এবং table summary তৈরি করে।
function printSections({ query, sectors, rows, total }) {
  return [
    {
      title: "Applied filters",
      fields: [
        {
          label: "Sectors",
          value:
            query.sectors
              .map(
                (id) =>
                  sectors.find((option) => option.value === String(id))
                    ?.label || "Sector #" + id
              )
              .join(", ") || "All sectors",
        },
        {
          label: "Month",
          value:
            query.month && query.year
              ? monthLabel(
                  query.year + "-" + String(query.month).padStart(2, "0")
                )
              : "All months",
        },
        {
          label: "Payment method",
          value: query.paymentMethod || "All payment methods",
        },
      ],
    },
    {
      title: "Filtered totals",
      inline: true,
      fontSize: 9,
      fields: [
        {
          label: "Filtered totals",
          value: `Records ${rows.length}  ·  Basic salary ${money(total.basics)}  ·  Gross salary ${money(total.gross)}  ·  Net receivable ${money(total.receivable)}`,
        },
      ],
    },
  ];
}

// Print preview অথবা expandable bank result table দেখায়।
export default function BankPayrollResults({ print, model, columns }) {
  const reduced = useReducedMotion();
  const sections = printSections(model);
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
              <Viewer
                title="Bank Payroll Summaries"
                filename="bank-payroll-summaries.pdf"
                columns={bankPdfColumns}
                data={model.rows}
                getRowLabel={(row) => value(row.accountHolder)}
                summarySections={sections}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(model.query)}
            title="Bank Payroll Overview"
            description="Totals and printing cover all records matching the applied filters."
            columns={columns}
            data={model.rows}
            loading={model.loading}
            getRowLabel={(row) => value(row.accountHolder)}
            summary={
              <>
                <span>
                  <strong>{model.rows.length}</strong> Records
                </span>
                <span>
                  <strong>{money(model.total.basics)}</strong> Basic
                </span>
                <span>
                  <strong>{money(model.total.gross)}</strong> Gross
                </span>
                <span>
                  <strong>{money(model.total.receivable)}</strong> Receivable
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
