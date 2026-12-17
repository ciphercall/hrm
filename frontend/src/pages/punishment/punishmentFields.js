import { value, dateLabel } from "../attendance/attendanceFields.js";
import { money } from "../payroll/payrollFields.js";
export { value, dateLabel, money };
export const statusOptions = ["approved", "declined", "pending"].map(
  (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })
);
export const types = ["Money", "Others"].map((value) => ({
  value,
  label: value,
}));
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.name ||
  row.employeeName ||
  "Employee";
export const employeeLabel = (row) =>
  employeeName(row) + " · " + value(row.employee?.emp_id);
export const person = (input) =>
  input && typeof input === "object"
    ? input.name ||
      [input.first_name, input.last_name].filter(Boolean).join(" ") ||
      value(input.id)
    : value(input);
export const employeeOption = (row) => ({
  value: String(row.id),
  label: [row.employeeName, row.empId, row.sectorName]
    .filter(Boolean)
    .join(" · "),
});
export const empty = () => ({
  employeeId: "",
  date: "",
  punishmentType: "",
  punishmentAmount: "",
  offense: "",
  crBy: "",
  appBy: "",
  status: "",
});
export const defaults = () => ({
  employee: "",
  status: "",
  start: "",
  end: "",
});
export function fromPunishment(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      Object.keys(empty()).map((key) => [key, row[key] ?? ""])
    ),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    date: String(row.date || "").slice(0, 10),
    crBy:
      row.crBy && typeof row.crBy === "object"
        ? (row.crBy.id ?? "")
        : (row.crBy ?? ""),
    appBy:
      row.appBy && typeof row.appBy === "object"
        ? (row.appBy.id ?? "")
        : (row.appBy ?? ""),
  };
}
export function punishmentPayload(form, edit = false) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export function validateAmount(form) {
  const amount = form.punishmentAmount;
  if (form.punishmentType === "Money" && String(amount).trim() === "")
    return "Enter the punishment amount.";
  if (
    String(amount).trim() !== "" &&
    (!Number.isFinite(Number(amount)) || Number(amount) < 0)
  )
    return "Amount must be a non-negative number.";
  return "";
}
export const monetaryTotal = (rows) =>
  rows
    .filter((row) => row.punishmentType === "Money")
    .reduce((sum, row) => sum + (Number(row.punishmentAmount) || 0), 0);
export const detailFields = [
  { key: "offense", label: "Offense", value: (row) => value(row.offense) },
  { key: "creator", label: "Created by", value: (row) => person(row.crBy) },
  { key: "approver", label: "Approved by", value: (row) => person(row.appBy) },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "22%",
    fontSize: 8,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [employeeName(row), value(row.employee?.emp_id)],
  },
  {
    key: "punishment",
    label: "Punishment",
    width: "19%",
    fontSize: 8,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [
      value(row.punishmentType),
      row.punishmentAmount == null || row.punishmentAmount === ""
        ? "—"
        : money(row.punishmentAmount),
    ],
  },
  {
    key: "date",
    label: "Date",
    width: "13%",
    fontSize: 8,
    paddingHorizontal: 5,
    paddingVertical: 4,
    value: (row) => dateLabel(row.date),
  },
  {
    key: "offense",
    label: "Offense",
    width: "22%",
    fontSize: 8,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.offense)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "24%",
    fontSize: 8,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [
      value(row.status),
      "By " + person(row.crBy),
      "Approved by " + person(row.appBy),
    ],
  },
];
