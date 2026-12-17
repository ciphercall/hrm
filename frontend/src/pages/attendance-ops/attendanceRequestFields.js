import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import {
  BIOMETRIC_METHOD_LABELS,
  integrityFlagEntries,
  punchMarkers,
} from "../attendance/attendanceWriteMerge.js";

const TIME_SOURCE_LABELS = {
  internet: "Internet",
  terminal: "Terminal",
  server_fallback: "Server fallback",
};

export const text = (input) =>
  input === null || input === undefined || input === "" ? "—" : String(input);
export const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "supervisor_approved", label: "Supervisor approved" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];
export const statusLabel = (status) =>
  statusOptions.find((option) => option.value === status)?.label ||
  text(status);
export const defaults = () => ({
  employeeId: "",
  sectorId: "",
  designation: "",
  department: "",
  status: "",
  from: "",
  to: "",
});
export function buildApiParams(filters) {
  return {
    limit: 100,
    ...Object.fromEntries(
      Object.entries(filters).filter(
        ([, value]) => value !== "" && value !== "all"
      )
    ),
  };
}
export function clock(input) {
  const match = String(input ?? "").match(/(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : null;
}
export const requestedTime = (row) => {
  const start = clock(row.requestedInTime),
    end = clock(row.requestedOutTime);
  return start || end ? `${start || "—"} / ${end || "no out time yet"}` : "—";
};
export const employeeName = (row) => text(row.employee?.name);
export const employeeLabel = (row) =>
  `${employeeName(row)} · ${text(row.employee?.id)}`;
export const sectorName = (row) => sectorLabelOf(row);
export const requestType = (row) => text(row.requestType?.replaceAll("_", " "));
export const workflowStage = (row) => text(row.workflowStage || "Requested");
// Face / fingerprint punch method stored next to the request's device type.
const biometricMethodLabel = (input) => {
  const method = String(input ?? "")
    .trim()
    .toLowerCase();
  return BIOMETRIC_METHOD_LABELS[method] || text(input);
};
export function allowedDecisions(row) {
  return [
    ...(row.canSupervisorAct
      ? [
          {
            role: "supervisor",
            decision: "approved",
            label: "Team leader approve",
          },
          {
            role: "supervisor",
            decision: "rejected",
            label: "Team leader reject",
          },
        ]
      : []),
    ...(row.canHrApprove
      ? [{ role: "hr", decision: "approved", label: "HR approve" }]
      : []),
    ...(row.canHrReject
      ? [{ role: "hr", decision: "rejected", label: "HR reject" }]
      : []),
  ];
}
export const detailFields = [
  {
    key: "designation",
    label: "Designation",
    value: (row) => text(row.employee?.designation),
  },
  {
    key: "department",
    label: "Department",
    value: (row) => text(row.employee?.department),
  },
  { key: "device", label: "Device type", value: (row) => text(row.deviceType) },
  {
    key: "inBiometricMethod",
    label: "In punch method",
    value: (row) =>
      biometricMethodLabel(
        row.requestedInBiometricMethod ?? row.requested_in_biometric_method
      ),
  },
  {
    key: "outBiometricMethod",
    label: "Out punch method",
    value: (row) =>
      biometricMethodLabel(
        row.requestedOutBiometricMethod ?? row.requested_out_biometric_method
      ),
  },
  {
    key: "lateMinutes",
    label: "Late minutes",
    value: (row) => text(punchMarkers(row).lateMinutes),
  },
  {
    key: "outsideWindow",
    label: "Outside shift window",
    value: (row) => {
      if ((row.outsideWindow ?? row.outside_window) == null) return "—";
      return punchMarkers(row).outsideWindow ? "Yes" : "No";
    },
  },
  {
    key: "timeSource",
    label: "Time source",
    value: (row) => {
      const source = punchMarkers(row).timeSource;
      return source ? TIME_SOURCE_LABELS[source] || text(source) : "—";
    },
  },
  {
    key: "gpsAccuracy",
    label: "GPS accuracy",
    value: (row) => {
      const accuracy = punchMarkers(row).gpsAccuracyMeters;
      return accuracy === null ? "—" : `±${Math.round(accuracy)} m`;
    },
  },
  {
    key: "integrityFlags",
    label: "Integrity flags",
    value: (row) =>
      integrityFlagEntries(punchMarkers(row).integrityFlags)
        .map((flag) => `${flag.label}: ${flag.value}`)
        .join(" · ") || "—",
  },
  { key: "reason", label: "Reason", value: (row) => text(row.reason) },
  {
    key: "deviceApproval",
    label: "Device approval",
    value: (row) => text(row.deviceApproval?.message),
  },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee / Sector",
    width: "28%",
    fields: [
      { key: "employeeName", label: "Employee", value: (row) => employeeName(row) },
      { key: "employeeId", label: "Employee ID", value: (row) => text(row.employee?.id) },
      { key: "sector", label: "Sector", value: (row) => sectorName(row) },
    ],
    lines: (row) => [
      employeeName(row),
      text(row.employee?.id),
      sectorName(row),
    ],
  },
  {
    key: "schedule",
    label: "Schedule",
    width: "24%",
    fields: [
      { key: "date", label: "Attendance date", value: (row) => text(row.attDate) },
      { key: "requestedTime", label: "Requested time", value: (row) => requestedTime(row) },
    ],
    lines: (row) => [text(row.attDate), requestedTime(row)],
  },
  {
    key: "request",
    label: "Request",
    width: "24%",
    fields: [
      { key: "requestType", label: "Request type", value: (row) => requestType(row) },
      { key: "deviceType", label: "Device type", value: (row) => text(row.deviceType) },
    ],
    lines: (row) => [requestType(row), text(row.deviceType)],
  },
  {
    key: "status",
    label: "Status / Workflow",
    width: "24%",
    fields: [
      { key: "status", label: "Status", value: (row) => statusLabel(row.status) },
      { key: "workflow", label: "Workflow stage", value: (row) => workflowStage(row) },
    ],
    lines: (row) => [statusLabel(row.status), workflowStage(row)],
  },
];
export function apiError(error, fallback) {
  return (
    Object.values(error?.response?.data?.errors || {})
      .flat()
      .find(Boolean) ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}
