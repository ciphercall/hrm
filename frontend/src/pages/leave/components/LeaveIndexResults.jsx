import React, { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LeaveOverviewTable from "./LeaveOverviewTable";
import { pdfColumns } from "../leaveFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Table বা print viewer দেখায় এবং সম্মানিত reduced-motion preference মেনে চলে।
export default function LeaveIndexResults({
  print,
  reducedMotion,
  rows,
  loading,
  selected,
  setSelected,
  refresh,
  query,
}) {
  return (
    <motion.div
      key={print ? "print" : "table"}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
    >
      {print ? (
        <Renderer permissions={[permissions.leave.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="Leave Report"
              filename="leaves.pdf"
              columns={pdfColumns}
              data={rows}
            />
          </Suspense>
        </Renderer>
      ) : (
        <LeaveOverviewTable
          rows={rows}
          loading={loading}
          selected={selected}
          setSelected={setSelected}
          onRefresh={refresh}
          query={query}
        />
      )}
    </motion.div>
  );
}
