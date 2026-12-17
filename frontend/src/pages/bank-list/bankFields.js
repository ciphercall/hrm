import { value } from "../attendance/attendanceFields.js";
export { value };
export const statusOptions = ["active", "inactive"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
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
export const empty = () => ({
  employeeId: "",
  bankName: "",
  bankBranch: "",
  accountHolder: "",
  accountNo: "",
  routingNo: "",
  note: "",
  crBy: "",
  status: "",
});
export const defaults = () => ({
  employee: "",
  bank: "",
  account: "",
  status: "",
});
export function fromBank(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      Object.keys(empty()).map((key) => [key, row[key] ?? ""])
    ),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    accountNo: String(row.accountNo ?? ""),
    routingNo: String(row.routingNo ?? ""),
    crBy:
      row.crBy && typeof row.crBy === "object"
        ? (row.crBy.id ?? "")
        : (row.crBy ?? ""),
  };
}
export function bankPayload(form, edit = false) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const detailFields = [
  { key: "note", label: "Note", value: (row) => value(row.note) },
  { key: "creator", label: "Created by", value: (row) => person(row.crBy) },
  {
    key: "routing",
    label: "Routing number",
    value: (row) => value(row.routingNo),
  },
  {
    key: "holder",
    label: "Account holder",
    value: (row) => value(row.accountHolder),
  },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "20%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [employeeName(row), value(row.employee?.emp_id)],
  },
  {
    key: "bank",
    label: "Bank / Branch",
    width: "16%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.bankName), value(row.bankBranch)],
  },
  {
    key: "account",
    label: "Account",
    width: "19%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.accountHolder), value(row.accountNo)],
  },
  {
    key: "routing",
    label: "Routing number",
    width: "12%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    value: (row) => value(row.routingNo),
  },
  {
    key: "note",
    label: "Note",
    width: "17%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    value: (row) => value(row.note),
  },
  {
    key: "status",
    label: "Status / Creator",
    width: "16%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.status), "By " + person(row.crBy)],
  },
];
