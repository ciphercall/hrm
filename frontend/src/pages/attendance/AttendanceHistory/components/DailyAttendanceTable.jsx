import React, { useMemo } from "react";
import dayjs from "dayjs";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import CheckinDayCell, { dayLetter, isLateRow } from "./CheckinDayCell";
import CheckinLegend from "./CheckinLegend";
import { attendanceDates, attendanceLabels } from "../../sectorSummaryFields";
import { minutes, text } from "../../teamAttendanceFields";
import "../../css/Attendance.css";
import "../../css/AttendanceMarks.css";

/**
 * Check-ins & check-outs as a day grid (sector-summary style): sticky employee
 * column with compact per-employee totals, then one full-card column per
 * calendar day. An optional print sheet tree is rendered by the parent page
 * through `printRoot`; see CheckinPrintTable.
 */

function employeeTotals(employee) {
  const totals = { P: 0, A: 0, L: 0, H: 0, LATE: 0 };
  for (const row of employee.dailyRows || []) {
    const letter = dayLetter(row);
    if (letter in totals) totals[letter] += 1;
    if (isLateRow(row) && letter === "P") totals.LATE += 1;
  }
  return totals;
}

function EmployeeCell({ row }) {
  const totals = row.totals || employeeTotals(row);
  const chips = [
    ["P", totals.P],
    ["A", totals.A],
    ["L", totals.L],
    ["H", totals.H],
  ];

  return (
    <div className="checkin-employee">
      <strong title={text(row.employeeName)}>{text(row.employeeName)}</strong>
      <span className="checkin-employee-id">
        {text(row.empId || row.employeeId)}
        {row.designationName ? ` · ${row.designationName}` : ""}
      </span>
      <span className="checkin-totals">
        <span className="checkin-total-row">
          {chips.map(([key, value]) => (
            <span
              key={key}
              className={`checkin-total-chip attendance-${key}`}
              title={`${attendanceLabels[key]} days in range`}
            >
              {key} {value}
            </span>
          ))}
        </span>
        <span className="checkin-total-row">
          <span className="checkin-total-chip checkin-total-chip--late" title="Late days in range">
            ◷ {totals.LATE}
          </span>
          <span className="checkin-total-chip checkin-total-chip--worked" title="Total working time">
            {minutes(row.summary?.totalWorkingMinutes)}
          </span>
        </span>
      </span>
    </div>
  );
}

export default function DailyAttendanceTable({ employees, meta, loading }) {
  const rows = useMemo(
    () =>
      (employees || []).map((employee) => ({
        ...employee,
        id: employee.employeeId,
        employeeName: employee.employeeName,
        totals: employeeTotals(employee),
      })),
    [employees]
  );

  const dates = useMemo(() => {
    const fromMeta = attendanceDates(meta?.startDate, meta?.endDate);
    if (fromMeta.length) return fromMeta;

    const seen = new Set();
    for (const employee of employees || []) {
      for (const row of employee.dailyRows || []) {
        if (row.date) seen.add(row.date);
      }
    }
    return [...seen].sort();
  }, [employees, meta]);

  const daysByEmployee = useMemo(() => {
    const map = new Map();
    for (const employee of rows) {
      const byDate = new Map();
      for (const row of employee.dailyRows || []) byDate.set(row.date, row);
      map.set(employee.employeeId, byDate);
    }
    return map;
  }, [rows]);

  const columns = useMemo(
    () => [
      {
        name: "Employee",
        width: "150px",
        minWidth: "150px",
        sortable: true,
        selector: (row) => row.employeeName,
        sticky: true,
        stickyLeft: "0px",
        cell: (row) => <EmployeeCell row={row} />,
      },
      ...dates.map((date) => ({
        name: (
          <span className="attendance-date">
            <strong>{dayjs(date).format("DD")}</strong>
            <small>{dayjs(date).format("MMM · ddd")}</small>
          </span>
        ),
        minWidth: "76px",
        cell: (row) => {
          const day = daysByEmployee.get(row.employeeId)?.get(date);
          return day ? (
            <CheckinDayCell
              row={day}
              officeStart={meta?.officeStart}
              toleranceMinutes={meta?.toleranceMinutes}
            />
          ) : (
            <span className="attendance-mark">—</span>
          );
        },
      })),
    ],
    [dates, daysByEmployee, meta?.officeStart, meta?.toleranceMinutes]
  );

  return (
    <div className="checkin-grid">
      <GlobalTable
        title="Check-ins, check-outs & locations"
        hideBannerHeading
        bannerCenter={<CheckinLegend />}
        columns={columns}
        data={rows}
        loading={loading}
        pagination={false}
        horizontalEdgeControl
        getRowLabel={(row) => text(row.employeeName)}
        emptyMessage="No employees matched the filters."
      />
    </div>
  );
}
