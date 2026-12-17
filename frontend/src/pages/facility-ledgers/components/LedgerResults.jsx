import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import {
  employeeName,
  collapseDetailFields,
  pdfColumns,
  ledgerTotals,
} from "../ledgerFields";
import { LedgerExpanded } from "./LedgerColumns";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Ledger PDF এবং expandable table-এ record count ও activity totals দেখায়।
export default function LedgerResults({
  print,
  rows,
  columns,
  loading,
  query,
  employees,
}) {
  const reduced = useReducedMotion(),
    totals = ledgerTotals(rows);
  const sections = [
    {
      title: "Applied filters",
      fields: [
        {
          label: "Employee",
          value:
            employees.find((option) => option.value === query.employee)
              ?.label ||
            (query.employee ? "Employee #" + query.employee : "All employees"),
        },
        { label: "From date", value: query.start ? query.start : "All dates" },
        { label: "To date", value: query.end ? query.end : "All dates" },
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
          <Renderer permissions={[permissions.employeeFacility.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Employee Facility Ledger"
                filename="employee-facility-ledger.pdf"
                columns={pdfColumns}
                data={rows}
                detailFields={collapseDetailFields}
                maxDetailColumns={6}
                detailLayout="compactGrid"
                getRowLabel={employeeName}
                summarySections={sections}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(query)}
            title="Facility Ledger Overview"
            columns={columns}
            data={rows}
            loading={loading}
            expandableRowsComponent={LedgerExpanded}
            getRowLabel={employeeName}
            summary={
              <>
                <span>
                  <strong>{rows.length}</strong> Records
                </span>
                <span>
                  <strong>{totals.transfers}</strong> Transfers
                </span>
                <span>
                  <strong>{totals.increments}</strong> Increments
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
