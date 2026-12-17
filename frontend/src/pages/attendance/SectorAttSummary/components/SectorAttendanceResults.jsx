import { useMemo, Suspense, lazy } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dayjs from "dayjs";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { attendanceLabels } from "../../sectorSummaryFields";
import { sectorSummaryContent } from "../config/sectorSummaryContent";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

/** Attendance table ও print report দেখায়, তারিখ বদলালে column তৈরি করে। */
export default function SectorAttendanceResults({
  report,
  dates,
  pdfColumns,
  print,
  loading,
  totals,
  reportTitle,
}) {
  const reducedMotion = useReducedMotion();
  // চলতি report-এর date অনুযায়ী employee/day/total table column সাজায়।
  const columns = useMemo(() => {
    return [
      {
        name: sectorSummaryContent.employee,
        width: "260px",
        minWidth: "260px",
        sortable: true,
        selector: (row) => row.empId,
        sticky: true,
        stickyLeft: "0px",
        cell: (row) => (
          <div className="attendance-employee">
            <strong>{row.empName}</strong>
            <small>{row.empId}</small>
          </div>
        ),
      },
      ...dates.map((date) => ({
        name: (
          <span className="attendance-date">
            <strong>{dayjs(date).format("DD")}</strong>
            <small>{dayjs(date).format("MMM · ddd")}</small>
          </span>
        ),
        minWidth: "70px",
        cell: (row) => {
          const mark = row.days[date] || "—";
          return (
            <span
              className={`attendance-mark attendance-${mark}`}
              title={`${dayjs(date).format("DD MMM YYYY")}: ${attendanceLabels[mark] || sectorSummaryContent.notRecorded}`}
            >
              {mark}
            </span>
          );
        },
      })),
      ...Object.entries(attendanceLabels).map(([key, label]) => ({
        total: true,
        name: label,
        minWidth: "90px",
        sortable: true,
        selector: (row) => row.totals[key],
        cell: (row) => (
          <strong className={`attendance-total attendance-${key}`}>
            {row.totals[key]}
          </strong>
        ),
      })),
    ];
  }, [dates]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={print ? "print" : "table"}
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
        transition={{ duration: 0.18 }}
      >
        {print && report.filters ? (
          <Suspense
            fallback={<p role="status">{sectorSummaryContent.printLoading}</p>}
          >
            <TablePdfViewer
              compactHeader
              title={reportTitle}
              filename={sectorSummaryContent.printFilename}
              columns={pdfColumns}
              data={report.rows}
            />
          </Suspense>
        ) : (
          <GlobalTable
            showColumnTotals
            key={
              report.filters
                ? `${report.filters.sector}-${report.filters.start}-${report.filters.end}`
                : "empty"
            }
            title={sectorSummaryContent.attendanceOverview}
            horizontalEdgeControl
            description={
              report.filters ? reportTitle : sectorSummaryContent.selectToLoad
            }
            columns={columns}
            data={report.rows}
            loading={loading}
            emptyMessage={
              report.filters
                ? sectorSummaryContent.emptyLoaded
                : sectorSummaryContent.emptyUnloaded
            }
            summary={
              <>
                <span>
                  <strong>{report.rows.length}</strong>{" "}
                  {sectorSummaryContent.employeeCount}
                </span>
                {Object.entries(attendanceLabels).map(([key, label]) => (
                  <span key={key}>
                    <strong>{totals[key]}</strong> {label}
                  </span>
                ))}
              </>
            }
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
