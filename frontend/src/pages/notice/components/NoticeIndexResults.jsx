import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { noticeName, pdfColumns } from "../noticeFields";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Search result-এর একই rows table ও print viewer-এ দেখায়।
export default function NoticeIndexResults({
  print,
  query,
  rows,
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
          <Renderer permissions={[permissions.notice.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <TablePdfViewer
                title="Notice Report"
                filename="notices.pdf"
                columns={pdfColumns}
                data={rows}
                getRowLabel={noticeName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(query)}
            title="Notice Overview"
            columns={columns}
            data={rows}
            loading={loading}
            getRowLabel={noticeName}
            summary={
              <>
                <span>
                  <strong>{rows.length}</strong> Notices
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
