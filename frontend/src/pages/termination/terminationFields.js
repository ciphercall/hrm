import { value, dateLabel } from "../attendance/attendanceFields.js";
import { sectorCodeOf } from "../../utils/sectorDisplay.js";
export { value, dateLabel };
export const statusOptions = ["approved", "declined", "pending"].map(
  (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })
);
export const types = [
  "Employment Termination",
  "Contract Termination",
  "Service Termination",
].map((value) => ({ value, label: value }));
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.name ||
  "Employee";
export const employeeLabel = (row) =>
  employeeName(row) + " · " + value(row.employee?.emp_id);
export const sectorName = (row) => {
  const name = String(row?.sector?.name || row?.sectorName || "").trim();
  const code = sectorCodeOf(row);
  if (!name) return code === null ? "—" : `Sector #${code}`;
  return code === null ? name : `${name} (${code})`;
};
export const person = (input) =>
  input && typeof input === "object"
    ? input.name ||
      [input.first_name, input.last_name].filter(Boolean).join(" ") ||
      value(input.id)
    : value(input);
const identity = (input) =>
  input && typeof input === "object" ? (input.id ?? "") : (input ?? "");
export const empty = () => ({
  employeeId: "",
  sectorId: "",
  terminationType: "",
  noticeDate: "",
  terminationDate: "",
  pfStatus: "",
  salaryStatus: "",
  attendanceStatus: "",
  messStatus: "",
  serviceStatus: "",
  others: "",
  note: "",
  crBy: "",
  appBy: "",
  status: "",
});
export const defaults = () => ({
  employee: "",
  sector: "",
  type: "",
  status: "",
  start: "",
  end: "",
});
export function fromTermination(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      Object.keys(empty()).map((key) => [key, row[key] ?? ""])
    ),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
    noticeDate: String(row.noticeDate || "").slice(0, 10),
    terminationDate: String(row.terminationDate || "").slice(0, 10),
    crBy: identity(row.crBy),
    appBy: identity(row.appBy),
  };
}
export function terminationPayload(form, edit = false, attachment = null) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (attachment) payload.append("attachment", attachment);
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export function validateTermination(form) {
  if (
    !form.employeeId ||
    !form.sectorId ||
    !form.terminationType ||
    !form.noticeDate ||
    !form.terminationDate
  )
    return "Choose an employee, sector, termination type and both dates.";
  if (form.terminationDate < form.noticeDate)
    return "Termination date must be on or after notice date.";
  return "";
}
export const attachmentUrl = (row) =>
  typeof row.attachment === "string" &&
  /^(https?:\/\/|\/(?!\/))/.test(row.attachment)
    ? row.attachment
    : "";
export const detailFields = [
  ["pfStatus", "Provident fund"],
  ["salaryStatus", "Salary"],
  ["attendanceStatus", "Attendance"],
  ["messStatus", "Meal"],
  ["serviceStatus", "Service"],
  ["others", "Others"],
  ["note", "Note"],
  ["crBy", "Created by"],
  ["appBy", "Approved by"],
].map(([key, label]) => ({
  key,
  label,
  value: (row) =>
    ["crBy", "appBy"].includes(key) ? person(row[key]) : value(row[key]),
}));
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee / Sector",
    width: "14%",
    lines: (row) => [
      employeeName(row),
      value(row.employee?.emp_id),
      sectorName(row),
    ],
  },
  {
    key: "type",
    label: "Termination type",
    width: "8%",
    value: (row) => value(row.terminationType),
  },
  {
    key: "schedule",
    label: "Schedule",
    width: "13%",
    lines: (row) => [
      "Notice " + dateLabel(row.noticeDate),
      "Termination " + dateLabel(row.terminationDate),
    ],
  },
  {
    key: "finalDues",
    label: "Final dues",
    width: "12%",
    lines: (row) => [
      `PF: ${value(row.pfStatus)}`,
      `Salary: ${value(row.salaryStatus)}`,
    ],
  },
  {
    key: "attendanceMeal",
    label: "Attendance & meal",
    width: "12%",
    lines: (row) => [
      `Attendance: ${value(row.attendanceStatus)}`,
      `Meal: ${value(row.messStatus)}`,
    ],
  },
  {
    key: "serviceOthers",
    label: "Service & others",
    width: "12%",
    lines: (row) => [
      `Service: ${value(row.serviceStatus)}`,
      `Others: ${value(row.others)}`,
    ],
  },
  {
    key: "note",
    label: "Note",
    width: "12%",
    value: (row) => value(row.note),
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "17%",
    lines: (row) => [
      value(row.status),
      "By " + person(row.crBy),
      "Approved by " + person(row.appBy),
    ],
  },
].map((column) => ({
  fontSize: 8.5,
  headerFontSize: 8.5,
  paddingHorizontal: 3,
  paddingVertical: 3,
  ...column,
}));
