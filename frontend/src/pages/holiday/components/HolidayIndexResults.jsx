import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { holidayName, duration, pdfColumns } from "../holidayFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// একই filtered rows table ও print viewer-এ পাঠায় এবং motion preference মানে।
export default function HolidayIndexResults({
  print,
  visible,
  query,
  columns,
  loading,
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
          <Renderer permissions={[permissions.holiday.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Holiday Report"
                filename="holidays.pdf"
                columns={pdfColumns}
                data={visible}
                getRowLabel={holidayName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(query)}
            title="Holiday Overview"
            columns={columns}
            data={visible}
            loading={loading}
            getRowLabel={holidayName}
            summary={
              <>
                <span>
                  <strong>{visible.length}</strong> Holidays
                </span>
                <span>
                  <strong>
                    {
                      visible.filter(
                        (row) => String(row.status).toLowerCase() === "approved"
                      ).length
                    }
                  </strong>{" "}
                  Approved
                </span>
                <span>
                  <strong>
                    {visible.reduce((sum, row) => sum + duration(row), 0)}
                  </strong>{" "}
                  Scheduled days
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
