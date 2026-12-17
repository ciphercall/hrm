import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { PunchMeta } from "../../PunchDetails";
import { text, dateLabel, dateTime } from "../../teamAttendanceFields";

const REQUEST_TYPE_LABELS = {
  manual_attendance: "Manual attendance",
  punch_correction: "Punch correction",
  direct_manual: "Direct manual entry",
};

function StatusPill({ value }) {
  if (!value) return <span className="attendance-history-muted">—</span>;
  return (
    <span className="request-status" data-status={String(value).toLowerCase()}>
      {value}
    </span>
  );
}

/**
 * Admin manual-edit trail, derived from the database (there is no old/new audit log):
 * approved/handled manual_attendance and punch_correction requests with their approver trail,
 * plus daily attendance rows written directly with source = 'manual'.
 */
export default function ManualEditsTable({ edits, loading }) {
  const rows = (edits || []).map((edit, index) => ({
    ...edit,
    id: `${edit.kind}-${edit.id}-${index}`,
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
      name: "Edit",
      cell: (row) => (
        <div className="employee-cell">
          <span>{REQUEST_TYPE_LABELS[row.requestType] || text(row.requestType)}</span>
          {row.attendanceType && <small>Type: {text(row.attendanceType)}</small>}
        </div>
      ),
    },
    {
      name: "Requested in / out",
      grow: 1.3,
      cell: (row) => (
        <div className="employee-cell attendance-write-punch">
          <span>{dateTime(row.requestedInTime)}</span>
          <small>{dateTime(row.requestedOutTime)}</small>
          {(row.requestedInDeviceType || row.requestedOutDeviceType) && (
            <small>
              {text(row.requestedInDeviceType)} / {text(row.requestedOutDeviceType)}
            </small>
          )}
        </div>
      ),
    },
    {
      name: "Location",
      grow: 1.3,
      cell: (row) => (
        <div className="employee-cell attendance-write-punch">
          <PunchMeta
            side="in"
            deviceType={row.requestedInDeviceType}
            deviceIdentifier={row.requestedInDeviceIdentifier}
            location={{
              lat: row.inLat ?? row.lat,
              lng: row.inLng ?? row.lng,
              address: row.inAddress ?? row.address,
            }}
            hasPunch={Boolean(row.inLat ?? row.lat)}
          />
          <PunchMeta
            side="out"
            deviceType={row.requestedOutDeviceType}
            deviceIdentifier={row.requestedOutDeviceIdentifier}
            location={{
              lat: row.outLat,
              lng: row.outLng,
              address: row.outAddress,
            }}
            hasPunch={Boolean(row.outLat)}
          />
        </div>
      ),
    },
    {
      name: "Approval",
      grow: 1.4,
      cell: (row) => (
        <div className="employee-cell">
          {row.supervisorStatus && (
            <small>
              Supervisor: {text(row.supervisorStatus)}
              {row.supervisorApprovedBy
                ? ` · ${row.supervisorApprovedBy}`
                : ""}
              {row.supervisorActionAt ? ` · ${dateTime(row.supervisorActionAt)}` : ""}
            </small>
          )}
          {row.hrStatus && (
            <small>
              HR: {text(row.hrStatus)}
              {row.hrApprovedBy ? ` · ${row.hrApprovedBy}` : ""}
              {row.hrActionAt ? ` · ${dateTime(row.hrActionAt)}` : ""}
            </small>
          )}
          {row.kind === "direct_manual" && (
            <small>Last updated {dateTime(row.updatedAt)}</small>
          )}
        </div>
      ),
    },
    {
      name: "Status",
      cell: (row) => <StatusPill value={row.status} />,
    },
  ];

  return (
    <GlobalTable
      title="Manual attendance edits by admins"
      description="Derived from manual/correction requests and their approver trail, plus manual daily entries."
      columns={columns}
      data={rows}
      loading={loading}
      pagination={false}
      emptyMessage="No manual edits in this period."
    />
  );
}
