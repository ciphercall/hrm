import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import {
  pdfColumns,
  summaryLabel,
  money,
  months,
} from "../payrollSummaryFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Summary report-কে PDF preview বা expandable result table-এ দেখায়।
export default function PayrollSummaryResults({
  print,
  rows,
  columns,
  loading,
  query,
  sectors,
  totals,
}) {
  const reduced = useReducedMotion();
  const sections = [
    {
      title: "Applied filters",
      fields: [
        {
          label: "Sector",
          value:
            sectors.find((row) => row.value === query.sector)?.label ||
            "All sectors",
        },
        {
          label: "Month",
          value:
            months.find((row) => row.value === query.month)?.label ||
            "All months",
        },
        { label: "Year", value: query.year || "All years" },
      ],
    },
    {
      title: "Filtered totals",
      columns: 4,
      compact: true,
      fields: [
        { label: "Gross salary", value: money(totals.total_sGross) },
        { label: "Net pay", value: money(totals.total_netPay) },
        { label: "Net receivable", value: money(totals.total_netReceivable) },
        { label: "Groups", value: rows.length },
      ],
    },
  ];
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
                title="Payroll Summaries"
                filename="payroll-summaries.pdf"
                columns={pdfColumns}
                data={rows}
                getRowLabel={summaryLabel}
                summarySections={sections}
              />
            </Suspense>
          </Renderer>
        ) : (
          <div className="payroll-summary-table">
            <GlobalTable
              showColumnTotals
              key={JSON.stringify(query)}
              title="Payroll Summary Overview"
              description="Totals cover all groups matching the applied filters."
              columns={columns}
              data={rows}
              loading={loading}
              getRowLabel={summaryLabel}
              summary={
                <>
                  <span>
                    <strong>{rows.length}</strong> Groups
                  </span>
                  <span>
                    <strong>{money(totals.total_sGross)}</strong> Gross
                  </span>
                  <span>
                    <strong>{money(totals.total_netPay)}</strong> Net pay
                  </span>
                  <span>
                    <strong>{money(totals.total_netReceivable)}</strong>{" "}
                    Receivable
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
