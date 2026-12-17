import React, { Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import permissions from "@/constant/permissions";
import { guestName, hasMeal, detailFields, pdfColumns } from "../guestFields";
import { guestPrintSections } from "./GuestIndexControls";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
// Guest report-এর print view এবং status summary-সহ data table দেখায়।
export default function GuestIndexResults({
  print,
  rows,
  columns,
  loading,
  query,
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
          <Renderer permissions={[permissions.guest.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title="Guest Report"
                filename="guests.pdf"
                columns={pdfColumns}
                data={rows}
                detailFields={detailFields}
                maxDetailColumns={4}
                getRowLabel={guestName}
                summarySections={guestPrintSections(query)}
              />
            </Suspense>
          </Renderer>
        ) : (
          <GlobalTable
            showColumnTotals
            key={JSON.stringify(query)}
            title="Guest Overview"
            columns={columns}
            data={rows}
            loading={loading}
            getRowLabel={guestName}
            summary={
              <>
                <span>
                  <strong>{rows.length}</strong> Guests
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
                  <strong>{rows.filter(hasMeal).length}</strong> With meals
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
