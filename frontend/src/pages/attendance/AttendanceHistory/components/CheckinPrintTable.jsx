import React from "react";
import dayjs from "dayjs";
import Icon from "@/components/ui/Icon";
import { attendanceLabels } from "../../sectorSummaryFields";
import { dayLetter, isLateRow } from "./CheckinDayCell";
import { minutes as minutesText, text } from "../../teamAttendanceFields";
import { buildPrintSheets } from "../checkinPrintSheets";

/**
 * Print-only sheets for the check-ins grid. Pages break both ways: at most
 * 31 day-columns across (A4 landscape) and as many employee rows per sheet
 * as fit (see checkinPrintSheets.js for the thresholds), with a repeating
 * header and a per-sheet `Page X of Y` line. The shared letterhead and
 * signature footer are prepended/appended by `usePrintView`; this root stays
 * hidden on screen.
 */

// Friday (5) and Saturday (6) are the weekend in this locale.
const isWeekend = (date) => {
  const day = dayjs(date).day();
  return day === 5 || day === 6;
};

const fmtTime = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("HH:mm") : "—";

function PrintPunchGlyphs({ row, side }) {
  const type = String(row[`${side}DeviceType`] || "").toLowerCase();
  const icon =
    row.source === "manual"
      ? "heroicons:pencil-square"
      : type === "zkteco" || type === "hikvision"
      ? "heroicons:finger-print"
      : type === "android"
      ? "heroicons:device-phone-mobile"
      : "heroicons:clock";
  const lat = side === "in" ? row.inLat ?? row.lat : row.outLat;
  const lng = side === "in" ? row.inLng ?? row.lng : row.outLng;
  const hasGps =
    lat !== null && lat !== undefined && lat !== "" &&
    lng !== null && lng !== undefined && lng !== "";
  const other = row[`${side}DeviceMatch`] === "other";

  return (
    <span className={other ? "print-glyphs is-other-sector" : "print-glyphs"}>
      <Icon icon={icon} />
      {hasGps && <Icon icon="heroicons:map-pin" />}
    </span>
  );
}

function printInTimeColor(row, officeStart, toleranceMinutes) {
  if (!row?.inTime || !officeStart) return undefined;
  const start = dayjs(`${row.date} ${officeStart}`);
  const punch = dayjs(row.inTime);
  if (!start.isValid() || !punch.isValid()) return undefined;
  if (punch.isBefore(start)) return "#15803d";
  if (punch.isAfter(start.add(Math.max(0, Number(toleranceMinutes || 0)), "minute"))) {
    return "#be123c";
  }
  return undefined;
}

function PrintDayCell({ row, weekend, officeStart, toleranceMinutes }) {
  if (!row) {
    return (
      <td className={`print-day is-none${weekend ? " is-weekend" : ""}`}>
        <span className="print-letter print-letter--none">—</span>
      </td>
    );
  }
  const letter = dayLetter(row);
  const color = attendanceLabels[letter]
    ? {
        P: "#0f766e",
        A: "#be123c",
        L: "#a16207",
        H: "#6d28d9",
      }[letter]
    : "#64748b";
  const statusClass = attendanceLabels[letter]
    ? `is-${letter.toLowerCase()}`
    : "is-none";
  const otherSector =
    letter === "P" &&
    (row.inDeviceMatch === "other" || row.outDeviceMatch === "other");

  return (
    <td
      className={`print-day ${statusClass}${weekend ? " is-weekend" : ""}${
        otherSector ? " is-other-sector" : ""
      }`}
    >
      <span className="print-letter" style={{ color }}>
        {letter}
        {isLateRow(row) && letter === "P" && (
          <span className="print-late-mark">*</span>
        )}
      </span>
      <div className="print-punch">
        <span className="print-side print-side--in" title="Check-in">
          <Icon icon="heroicons:arrow-right-on-rectangle" />
        </span>
        <span
          className="print-time"
          style={{ color: printInTimeColor(row, officeStart, toleranceMinutes) }}
        >
          {fmtTime(row.inTime)}
        </span>
      </div>
      <div className="print-punch">
        <span className="print-side print-side--out" title="Check-out">
          <Icon icon="heroicons:arrow-left-on-rectangle" />
        </span>
        <span className="print-time">{fmtTime(row.outTime)}</span>
      </div>
      <div className="print-glyph-row">
        <PrintPunchGlyphs row={row} side="in" />
        <PrintPunchGlyphs row={row} side="out" />
      </div>
      {Number(row.workMinutes || 0) > 0 && (
        <span className="print-work" title="Working time this day">
          {minutesText(row.workMinutes)}
        </span>
      )}
    </td>
  );
}

function PrintLegend() {
  return (
    <div className="print-legend">
      <span className="print-legend-item">
        <b className="print-legend-key">P</b> Present
      </span>
      <span className="print-legend-item">
        <b className="print-legend-key">A</b> Absent
      </span>
      <span className="print-legend-item">
        <b className="print-legend-key">L</b> Leave
      </span>
      <span className="print-legend-item">
        <b className="print-legend-key">H</b> Holiday
      </span>
      <span className="print-legend-item">
        <b className="print-legend-key">—</b> Not recorded
      </span>
      <span className="print-legend-item">
        <b className="print-legend-key">*</b> Late
      </span>
      <span className="print-legend-item">
        <span className="print-legend-key">
          <span className="print-side print-side--in" title="Check-in">
            <Icon icon="heroicons:arrow-right-on-rectangle" />
          </span>
        </span>{" "}
        Check-in
      </span>
      <span className="print-legend-item">
        <span className="print-legend-key">
          <span className="print-side print-side--out" title="Check-out">
            <Icon icon="heroicons:arrow-left-on-rectangle" />
          </span>
        </span>{" "}
        Check-out
      </span>
      <span className="print-legend-item">
        <span className="print-legend-key">
          <Icon icon="heroicons:finger-print" />
        </span>{" "}
        Registered device
      </span>
      <span className="print-legend-item">
        <span className="print-legend-key">
          <Icon icon="heroicons:device-phone-mobile" />
        </span>{" "}
        Android app
      </span>
      <span className="print-legend-item">
        <span className="print-legend-key">
          <Icon icon="heroicons:pencil-square" />
        </span>{" "}
        Manual entry
      </span>
      <span className="print-legend-item">
        <span className="print-legend-key">
          <Icon icon="heroicons:map-pin" />
        </span>{" "}
        Location captured
      </span>
      <span className="print-legend-item">
        Dashed orange outline = device of another sector
      </span>
    </div>
  );
}

export default function CheckinPrintTable({
  employees,
  dates,
  contextLabel,
  officeStart,
  toleranceMinutes,
}) {
  const sheets = buildPrintSheets(employees || [], dates || []);
  const rangeLabel =
    dates?.length > 0
      ? `${dayjs(dates[0]).format("DD MMM YYYY")} – ${dayjs(
          dates[dates.length - 1]
        ).format("DD MMM YYYY")}`
      : "";

  return (
    <div className="checkin-print-root">
      {sheets.map((sheet) => (
        <section key={sheet.page} className="checkin-print-sheet">
          <header className="print-sheet-header">
            <div>
              <strong className="print-sheet-title">
                Attendance History — Check-ins &amp; check-outs
              </strong>{" "}
              <span className="print-sheet-meta">
                {rangeLabel}
                {contextLabel ? ` · ${contextLabel}` : ""}
              </span>
            </div>
            <span className="print-context-page">
              Page {sheet.page} of {sheet.totalPages}
            </span>
          </header>
          <PrintLegend />
          <table>
            <thead>
              <tr>
                <th className="print-emp-head" style={{ width: "13%" }}>
                  Employee
                </th>
                {sheet.days.map((date) => (
                  <th
                    key={date}
                    className={`print-day-head${
                      isWeekend(date) ? " is-weekend" : ""
                    }`}
                  >
                    <span className="print-day-num">
                      {dayjs(date).format("DD")}
                    </span>
                    <span className="print-day-sub">
                      {dayjs(date).format("MMM · ddd")}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((employee) => {
                const byDate = new Map(
                  (employee.dailyRows || []).map((row) => [row.date, row])
                );
                const designation = employee.designationName;
                return (
                  <tr key={employee.employeeId}>
                    <td className="print-emp">
                      <span className="print-emp-name">
                        {text(employee.employeeName)}
                      </span>
                      <span className="print-emp-meta">
                        {text(employee.empId || employee.employeeId)}
                        {designation ? ` · ${designation}` : ""}
                        {` · ${minutesText(
                          employee.summary?.totalWorkingMinutes
                        )}`}
                      </span>
                    </td>
                    {sheet.days.map((date) => (
                      <PrintDayCell
                        key={date}
                        row={byDate.get(date)}
                        weekend={isWeekend(date)}
                        officeStart={officeStart}
                        toleranceMinutes={toleranceMinutes}
                      />
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
