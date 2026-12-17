import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { PunchMeta } from "../../PunchDetails";
import {
  text,
  dateLabel,
  dateTime,
  minutes,
  late,
  attendanceKind,
} from "../../teamAttendanceFields";
import "../../css/Attendance.css";
export function DailyType({ row }) {
  return (
    <span
      className={`team-attendance-type${late(row) ? " is-late" : ""}`}
      data-type={attendanceKind(row)}
    >
      {text(row.attendanceType)}
      {late(row) ? " · Late" : ""}
    </span>
  );
}
export default function TeamAttendanceDaily({ data }) {
  const rows = (data.dailyRows || []).map((row, index) => ({
    ...row,
    id: row.date || index,
  }));
  const columns = [
    {
      name: "Date",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => <strong>{dateLabel(row.date)}</strong>,
    },
    {
      name: "In / Out",
      cell: (row) => (
        <div className="employee-cell attendance-write-punch">
          <span>{dateTime(row.inTime)}</span>
          <small>{dateTime(row.outTime)}</small>
          <PunchMeta
            side="in"
            deviceType={row.inDeviceType}
            deviceIdentifier={row.inDeviceIdentifier}
            location={{
              lat: row.lat ?? row.inLat,
              lng: row.lng ?? row.inLng,
              address: row.address ?? row.inAddress,
            }}
            hasPunch={Boolean(row.inDeviceType)}
          />
          <PunchMeta
            side="out"
            deviceType={row.outDeviceType}
            deviceIdentifier={row.outDeviceIdentifier}
            location={{
              lat: row.lat ?? row.outLat,
              lng: row.lng ?? row.outLng,
              address: row.address ?? row.outAddress,
            }}
            hasPunch={Boolean(row.outDeviceType)}
          />
        </div>
      ),
    },
    {
      name: "Work",
      total: true,
      totalFormat: minutes,
      selector: (row) => row.workMinutes,
      cell: (row) => <strong>{minutes(row.workMinutes)}</strong>,
    },
    { name: "Attendance", cell: (row) => <DailyType row={row} /> },
    {
      name: "Late",
      total: (row) =>
        late(row)
          ? Math.max(
              Number(row.lateMinutes) || 0,
              Number(row.dynamicLateMinutes) || 0
            )
          : 0,
      totalFormat: (value) => `${value}m`,
      cell: (row) => (
        <span>
          {late(row)
            ? `${Math.max(Number(row.lateMinutes) || 0, Number(row.dynamicLateMinutes) || 0)}m`
            : "—"}
        </span>
      ),
    },
  ];
  return (
    <div className="team-attendance-daily">
      <GlobalTable
        showColumnTotals
        title={`Daily attendance · ${text(data.employeeName)}`}
        data={rows}
        columns={columns}
        rowsPerPage={50}
        rowsPerPageOptions={[50, 100, 200]}
        emptyMessage="No daily attendance available for this period."
      />
    </div>
  );
}
