import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { text, dateLabel } from "../../teamAttendanceFields";

function StatusPill({ value }) {
  if (!value) return <span className="attendance-history-muted">—</span>;
  return (
    <span className="request-status" data-status={String(value).toLowerCase()}>
      {value}
    </span>
  );
}

/**
 * Leave records overlapping the selected range, with type, span, duration and status.
 */
export default function LeavesTable({ leaves, loading }) {
  const rows = (leaves || []).map((leave) => ({
    ...leave,
    id: leave.id,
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
      name: "Leave type",
      selector: (row) => row.leaveTypeName,
      cell: (row) => (
        <div className="employee-cell">
          <span>{text(row.leaveTypeName)}</span>
          {row.isPaid !== null && row.isPaid !== undefined && (
            <small>{row.isPaid ? "Paid" : "Unpaid"}</small>
          )}
        </div>
      ),
    },
    {
      name: "From",
      sortable: true,
      selector: (row) => row.startDate,
      cell: (row) => dateLabel(row.startDate),
    },
    {
      name: "To",
      selector: (row) => row.endDate,
      cell: (row) => dateLabel(row.endDate),
    },
    {
      name: "Days in range",
      selector: (row) => row.daysInRange,
      cell: (row) => <strong>{text(row.daysInRange)}</strong>,
    },
    {
      name: "Reason",
      grow: 1.4,
      cell: (row) => (
        <span className="attendance-history-clamp" title={row.reason || ""}>
          {text(row.reason || row.note)}
        </span>
      ),
    },
    {
      name: "Applied by",
      cell: (row) => text(row.appliedBy || row.approvedBy),
    },
    {
      name: "Status",
      cell: (row) => <StatusPill value={row.status} />,
    },
  ];

  return (
    <GlobalTable
      title="Leave records"
      description="Approved and pending leaves overlapping the selected period."
      columns={columns}
      data={rows}
      loading={loading}
      pagination={false}
      emptyMessage="No leave records in this period."
    />
  );
}
