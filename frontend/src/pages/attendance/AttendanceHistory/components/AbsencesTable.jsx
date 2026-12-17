import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { text, dateLabel } from "../../teamAttendanceFields";

const KIND_LABELS = {
  explicit_absent: "Absent (recorded)",
  no_record: "No record",
};

function KindPill({ row }) {
  const kind = row.kind || "";
  return (
    <span
      className="team-attendance-type"
      data-type={kind === "explicit_absent" ? "absent" : "none"}
    >
      {KIND_LABELS[kind] || text(kind)}
    </span>
  );
}

/**
 * Absence detail: days explicitly recorded absent, plus (when enabled) in-range days with no
 * punch, no leave and no holiday.
 */
export default function AbsencesTable({ absences, loading }) {
  const rows = (absences || []).map((absence, index) => ({
    ...absence,
    id: `${absence.employeeId}-${absence.date}-${index}`,
  }));

  const columns = [
    {
      name: "Employee",
      grow: 1.2,
      sortable: true,
      selector: (row) => row.employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{text(row.employeeName)}</strong>
          <small>{text(row.empId || row.employeeId)}</small>
        </div>
      ),
    },
    {
      name: "Date",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => <strong>{dateLabel(row.date)}</strong>,
    },
    {
      name: "Kind",
      cell: (row) => <KindPill row={row} />,
    },
    {
      name: "Recorded type",
      cell: (row) => text(row.attendanceType),
    },
    {
      name: "Holiday",
      cell: (row) =>
        row.holidayName ? (
          <span className="attendance-history-holiday">{row.holidayName}</span>
        ) : (
          <span className="attendance-history-muted">—</span>
        ),
    },
    {
      name: "Leave on day",
      cell: (row) => (row.hasLeave ? "Yes" : "No"),
    },
  ];

  return (
    <GlobalTable
      title="Absence detail"
      description="Recorded absences plus days with no punch, leave or holiday in the period."
      columns={columns}
      data={rows}
      loading={loading}
      pagination={false}
      emptyMessage="No absences in this period."
    />
  );
}
