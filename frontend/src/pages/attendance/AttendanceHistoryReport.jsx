import React, { useMemo, useState } from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import HistorySummaryCards from "./AttendanceHistory/components/HistorySummaryCards";
import HistorySectionTabs from "./AttendanceHistory/components/HistorySectionTabs";
import DailyAttendanceTable from "./AttendanceHistory/components/DailyAttendanceTable";
import CheckinPrintTable from "./AttendanceHistory/components/CheckinPrintTable";
import { attendanceDates } from "./sectorSummaryFields";
import ManualEditsTable from "./AttendanceHistory/components/ManualEditsTable";
import LeavesTable from "./AttendanceHistory/components/LeavesTable";
import AbsencesTable from "./AttendanceHistory/components/AbsencesTable";
import buildHistoryFields from "./AttendanceHistory/buildHistoryFields";
import useAttendanceHistoryReport from "./hooks/useAttendanceHistoryReport";
import { SECTIONS } from "./attendanceHistoryFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./css/Attendance.css";
import "./css/AttendanceHistory.css";

/**
 * Attendance history: one employee or a group of employees over a date range, showing
 * check-ins/check-outs with locations, admin manual edits, leaves and absences.
 */
export default function AttendanceHistoryReport() {
  const history = useAttendanceHistoryReport();
  const [activeSection, setActiveSection] = useState("punches");

  const fields = useMemo(
    () =>
      buildHistoryFields({
        draft: history.draft,
        patch: (patch) => {
          Object.entries(patch).forEach(([key, value]) =>
            history.patch(key, value)
          );
        },
        toggleSection: history.toggleSection,
        sectors: history.sectors,
        employees: history.employees,
        leaveTypes: history.leaveTypes,
        employeeLoading: history.employeeLoading,
      }),
    [
      history.draft,
      history.patch,
      history.toggleSection,
      history.sectors,
      history.employees,
      history.leaveTypes,
      history.employeeLoading,
    ]
  );

  const report = history.report;
  const sections = SECTIONS.filter(
    (section) => history.query?.sections?.[section.key]
  );

  const counts = {
    punches: report?.employees?.length ?? 0,
    manualEdits: report?.manualEdits?.length ?? 0,
    leaves: report?.leaves?.length ?? 0,
    absences: report?.absences?.length ?? 0,
  };

  const effectiveSection = sections.some((s) => s.key === activeSection)
    ? activeSection
    : sections[0]?.key;

  const { printRef, printView, printFrame } = usePrintView({
    title: "Attendance History — Check-ins & check-outs",
    printStyles: `
      @page { size: A4 landscape; margin: 8mm; }
      body { color-adjust: exact; -webkit-print-color-adjust: exact; }
      .checkin-print-root { display: block !important; }
      .checkin-print-sheet { break-after: page; page-break-after: always; }
      .checkin-print-sheet:last-child { break-after: auto; page-break-after: auto; }
      .checkin-print-sheet table { width: 100%; border-collapse: collapse; table-layout: fixed; border: 1px solid #94a3b8; }
      .checkin-print-sheet th, .checkin-print-sheet td { border: 0.5px solid #dbe3ea; padding: 2px 1.5px; text-align: center; vertical-align: middle; }
      .checkin-print-sheet td.print-day { padding: 1px 1.5px; overflow: hidden; font-size: 0; line-height: 0; }
      .checkin-print-sheet thead { display: table-header-group; }
      .checkin-print-sheet thead th { background: #e6f7f4; color: #0f3f3a; font-size: 6.5px; padding: 3px 2px; border-bottom: 1px solid #5eaaa0; line-height: 1.15; }
      .checkin-print-sheet tr { break-inside: avoid; page-break-inside: avoid; }
      .checkin-print-sheet .print-emp-head { text-align: left; padding-left: 5px; font-size: 7px; }
      .checkin-print-sheet .print-day-num { display: block; font-size: 8px; font-weight: 800; }
      .checkin-print-sheet .print-day-sub { display: block; font-size: 5.8px; font-weight: 600; color: #3f6f68; }
      .checkin-print-sheet th.is-weekend { background: #eef5f3; color: #335e58; }
      .checkin-print-sheet td.is-weekend { background: #f8fbfa; }
      .checkin-print-sheet tbody tr:nth-child(even) td { background: #f6f9fc; }
      .checkin-print-sheet tbody tr:nth-child(even) td.is-weekend { background: #eef4f7; }
      .checkin-print-sheet .print-emp { text-align: left; padding: 3px 5px; font-size: 8px; line-height: 1.25; }
      .checkin-print-sheet .print-emp-name { display: block; font-weight: 700; font-size: 8px; color: #0f172a; }
      .checkin-print-sheet .print-emp-meta { display: block; font-size: 6.2px; color: #64748b; margin-top: 1px; line-height: 1.25; }
      .checkin-print-sheet .print-letter { display: inline-block; vertical-align: top; min-width: 13px; padding: 0 2px; border-radius: 3px; font-weight: 800; font-size: 8.5px; line-height: 1.2; }
      .checkin-print-sheet td.is-p .print-letter { background: #d1fae5; }
      .checkin-print-sheet td.is-a .print-letter { background: #fee2e2; }
      .checkin-print-sheet td.is-l .print-letter { background: #fef3c7; }
      .checkin-print-sheet td.is-h .print-letter { background: #ede9fe; }
      .checkin-print-sheet td.is-none .print-letter { color: #94a3b8; font-weight: 600; }
      .checkin-print-sheet .print-late-mark { font-size: 6.5px; color: #b91c1c; vertical-align: super; margin-left: 1px; }
      .checkin-print-sheet .print-punch { display: flex; align-items: center; justify-content: center; gap: 1px; font-size: 6.4px; line-height: 1.1; white-space: nowrap; font-variant-numeric: tabular-nums; font-family: Arial, Helvetica, sans-serif; text-align: center; padding: 0 1px; max-width: 100%; min-width: 0; }
      .checkin-print-sheet .print-side { display: inline-flex; font-size: 5.4px; flex: none; }
      .checkin-print-sheet .print-side--in { color: #0f766e; }
      .checkin-print-sheet .print-side--out { color: #64748b; }
      .checkin-print-sheet .print-time { font-weight: 600; }
      .checkin-print-sheet .print-glyphs { display: inline-flex; align-items: center; gap: 0.5px; }
      .checkin-print-sheet .print-glyph-row { display: flex; align-items: center; justify-content: center; gap: 2px; font-size: 4.4px; line-height: 1; max-width: 100%; min-width: 0; white-space: nowrap; }
      .checkin-print-sheet .print-work { display: inline-block; vertical-align: top; margin-top: 0; padding: 0 2px; border-radius: 3px; background: #ccfbf1; color: #115e59; font-size: 5.8px; font-weight: 700; line-height: 1.2; }
      /* Other-sector highlight comes after the zebra/weekend rules so it wins. */
      .checkin-print-sheet .is-other-sector { outline: 1.5px dashed #ea580c; outline-offset: -2px; background: rgba(249, 115, 22, 0.22); }
      .checkin-print-sheet tbody td.is-other-sector, .checkin-print-sheet tbody td.is-weekend.is-other-sector { background: rgba(249, 115, 22, 0.22); }
      .checkin-print-sheet tbody tr:nth-child(even) td.is-other-sector { background: rgba(249, 115, 22, 0.22); }
      .checkin-print-sheet .print-sheet-header { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0 0 3px; }
      .checkin-print-sheet .print-sheet-title { font-size: 9px; font-weight: 700; color: #0f3f3a; }
      .checkin-print-sheet .print-sheet-meta { font-size: 7.5px; color: #64748b; }
      .checkin-print-sheet .print-context-page { font-size: 8px; font-weight: 700; color: #0f3f3a; white-space: nowrap; }
      .checkin-print-sheet .print-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font-size: 6.5px; color: #475569; margin: 0 0 4px; padding: 2px 5px; border: 0.5px solid #dbe3ea; border-radius: 3px; background: #f8fafc; }
      .checkin-print-sheet .print-legend-item { display: inline-flex; align-items: center; gap: 2px; white-space: nowrap; }
      .checkin-print-sheet .print-legend-key { font-weight: 800; color: #0f766e; }
      .shared-print-signatures { break-inside: avoid; page-break-inside: avoid; }
    `,
  });

  const printDates = useMemo(
    () => attendanceDates(history.meta?.startDate, history.meta?.endDate),
    [history.meta]
  );

  // The sheet header already prints the title and the date range, so this
  // label carries only the scope (sector) — never a copy of the title.
  const printContextLabel = useMemo(() => {
    const sectorId = history.query?.sectorId;
    if (!sectorId) return "All sectors";
    const sector = (history.sectors || []).find(
      (option) => String(option.value) === String(sectorId)
    );
    return sector ? sector.label : "All sectors";
  }, [history.query, history.sectors]);

  return (
    <div className="circular-workspace employee-workspace attendance-history-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>ATTENDANCE HISTORY</h1>
          <p>
            Check-ins and check-outs with locations, admin manual edits, leaves
            and absences for one employee or a group, over a selected date range.
          </p>
        </div>
      </header>

      <GlobalFilters
        title="Attendance history filters"
        fields={fields}
        columns={4}
        loading={history.loading}
        onSearch={history.search}
        onReset={history.reset}
        onRefresh={history.query ? history.reload : undefined}
        actions={
          <>
            <ExportCSV data={history.csv} />
          </>
        }
      />

      {history.error && (
        <div role="alert" className="employee-error">
          <Icon icon="heroicons:exclamation-circle" />
          {history.error}
        </div>
      )}

      {!history.query && !history.error && (
        <section className="attendance-history-hint">
          <Icon icon="heroicons:information-circle" />
          <p>
            Pick a sector or employees and a date range, then press Search to
            load attendance history.
          </p>
        </section>
      )}

      {history.query && (
        <>
          <HistorySummaryCards meta={history.meta} summary={report?.summary} />

          {sections.length > 0 && (
            <HistorySectionTabs
              sections={sections}
              active={effectiveSection}
              counts={counts}
              onChange={setActiveSection}
            />
          )}

          {effectiveSection === "punches" && (
            <>
              {history.canPrint && (
                <div>
                  <button
                    type="button"
                    className="checkin-print-button"
                    onClick={printView}
                    disabled={!report?.employees?.length || history.loading}
                  >
                    <Icon icon="heroicons:printer" />
                    Print check-ins (A4 landscape)
                  </button>
                </div>
              )}
              <DailyAttendanceTable
                employees={report?.employees}
                meta={history.meta}
                loading={history.loading}
              />
              {history.totalPages > 1 && (
                <div className="checkin-pager">
                  <button
                    type="button"
                    className="checkin-print-button"
                    disabled={history.page <= 1 || history.loading}
                    onClick={() => history.setPage((page) => Math.max(1, page - 1))}
                  >
                    ← Prev
                  </button>
                  <span>
                    Page {history.page} of {history.totalPages} ·{" "}
                    {history.totalRows} employees
                  </span>
                  <button
                    type="button"
                    className="checkin-print-button"
                    disabled={
                      history.page >= history.totalPages || history.loading
                    }
                    onClick={() =>
                      history.setPage((page) =>
                        Math.min(history.totalPages, page + 1)
                      )
                    }
                  >
                    Next →
                  </button>
                </div>
              )}
              <div ref={printRef}>
                <CheckinPrintTable
                  employees={report?.employees || []}
                  dates={printDates}
                  contextLabel={printContextLabel}
                  officeStart={history.meta?.officeStart}
                  toleranceMinutes={history.meta?.toleranceMinutes}
                />
              </div>
              {printFrame}
            </>
          )}

          {effectiveSection === "manualEdits" && (
            <ManualEditsTable
              edits={report?.manualEdits}
              loading={history.loading}
            />
          )}

          {effectiveSection === "leaves" && (
            <LeavesTable leaves={report?.leaves} loading={history.loading} />
          )}

          {effectiveSection === "absences" && (
            <AbsencesTable
              absences={report?.absences}
              loading={history.loading}
            />
          )}
        </>
      )}
    </div>
  );
}
