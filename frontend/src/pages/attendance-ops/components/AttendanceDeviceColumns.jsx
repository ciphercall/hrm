import React from "react";
import {
  text,
  deviceName,
  deviceType,
  sectorName,
  ownerName,
  userCount,
  allowedStatuses as getAllowedStatuses,
} from "../deviceFields";

// Status অনুমতি থাকলে update trigger, না হলে read-only label দেখায়।
export function DeviceStatus({
  row,
  busy,
  loading,
  onChange,
  allowedStatuses = getAllowedStatuses,
}) {
  return allowedStatuses(row).length ? (
    <button
      type="button"
      className="device-status"
      data-status={row.status}
      disabled={busy || loading}
      aria-label={`Update status for ${deviceName(row)}`}
      onClick={() => onChange(row)}
    >
      {text(row.status)}
    </button>
  ) : (
    <span className="device-status" data-status={row.status}>
      {text(row.status)}
    </span>
  );
}

// Attendance device registry-এর display columns তৈরি করে।
export default function buildAttendanceDeviceColumns({
  busy,
  loading,
  openStatus,
  actions,
}) {
  return [
    {
      name: "Device",
      sortable: true,
      selector: deviceName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{deviceName(row)}</strong>
          <small>{text(row.deviceIdentifier)}</small>
          <small>{deviceType(row)}</small>
        </div>
      ),
    },
    {
      name: "Sector / Owner",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{sectorName(row)}</strong>
          <small>{ownerName(row)}</small>
        </div>
      ),
    },
    {
      total: { Requests: "requestCount" },
      name: "Activity",
      sortable: true,
      selector: (row) => row.lastSeen,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{row.requestCount ?? 0} requests</strong>
          <small>
            {userCount(row)} {row.deviceType === "zkteco" ? "users" : "faces"}
          </small>
          <small>Last seen {text(row.lastSeen)}</small>
        </div>
      ),
    },
    {
      name: "Status / Approval",
      cell: (row) => (
        <div className="employee-cell">
          <DeviceStatus
            row={row}
            busy={busy}
            loading={loading}
            onChange={openStatus}
            allowedStatuses={getAllowedStatuses}
          />
          {row.approvalRequirement?.message && (
            <small className="device-requirement">
              {text(row.approvalRequirement.message)}
            </small>
          )}
        </div>
      ),
    },
    { name: "Actions", width: "104px", cell: actions },
  ];
}
