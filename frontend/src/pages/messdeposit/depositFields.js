import dayjs from "dayjs";
import {
  numeric,
  round,
  money,
  value,
  person,
  sectorName,
  dateLabel,
} from "../bazar/bazarFields.js";
import { sectorCodeText } from "../../utils/sectorDisplay.js";
export const types = [
  { label: "Deposit", value: "deposit" },
  { label: "Withdraw", value: "withdraw" },
];
export const defaults = () => ({
  messDepositId: "",
  departmentId: "",
  employeeId: "",
  sectorId: "",
  tType: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
export const empty = () => ({
  departmentId: "",
  employeeId: "",
  sectorId: "",
  tType: "deposit",
  dAmount: "",
  tDate: dayjs().format("YYYY-MM-DD"),
  note: "",
  crBy: "",
  appBy: "",
  status: "",
});
export function validate(form, balance) {
  if (
    !form.employeeId ||
    !form.departmentId ||
    !form.sectorId ||
    !form.tDate ||
    !dayjs(form.tDate).isValid()
  )
    return "Choose an employee, department, sector and valid date.";
  if (
    !types.some((t) => t.value === form.tType) ||
    form.dAmount === "" ||
    !Number.isFinite(Number(form.dAmount)) ||
    Number(form.dAmount) <= 0
  )
    return "Choose a transaction type and enter a positive amount.";
  return "";
}
export function payload(form, edit = false) {
  const result = new FormData();
  for (const key of [
    "employeeId",
    "departmentId",
    "sectorId",
    "tType",
    "tDate",
    "note",
    "crBy",
    "appBy",
  ])
    result.append(key, form[key] ?? "");
  result.append(
    "dAmount",
    form.tType === "deposit" ? Number(form.dAmount) : -Number(form.dAmount)
  );
  if (edit) result.append("_method", "PATCH");
  result.append("status", form.status || "");
  return result;
}
export const departmentName = (row) =>
  row.department?.name || row.departmentName || "—";
export function monthlyTotal(rows, row) {
  return round(
    rows
      .filter(
        (r) =>
          String(r.status).toLowerCase() === "approved" &&
          String(r.tDate).slice(0, 7) === String(row.tDate).slice(0, 7) &&
          String(r.employee?.id ?? r.employeeId) ===
            String(row.employee?.id ?? row.employeeId) &&
          String(r.sector?.id ?? r.sectorId) ===
            String(row.sector?.id ?? row.sectorId)
      )
      .reduce((sum, r) => sum + numeric(r.dAmount), 0)
  );
}
export const pdfColumns = [
  {
    key: "id",
    label: "Deposit / Date",
    width: "10%",
    lines: (r) => [value(r.messDepositId || r.id), dateLabel(r.tDate)],
  },
  {
    key: "sector",
    label: "Employee / Sector",
    width: "17%",
    lines: (r) => [
      employeeName(r),
      r.employee?.emp_id || "",
      sectorName(r),
      `Sector code: ${sectorCodeText(r)}`,
    ],
  },
  {
    key: "department",
    label: "Department",
    width: "9%",
    lines: (r) => [departmentName(r)],
  },
  {
    key: "typeAmount",
    label: "Type / Amount",
    width: "13%",
    lines: (r) => [value(r.tType), money(r.dAmount)],
  },
  {
    key: "cumulativeMonthly",
    label: "Cumulative / Monthly",
    width: "15%",
    lines: (r) => [
      `Cumulative: ${r.totalDepAmount == null ? "—" : money(r.totalDepAmount)}`,
      `Monthly net: ${r._monthlyApprovedNet == null ? "—" : money(r._monthlyApprovedNet)}`,
    ],
  },
  {
    key: "note",
    label: "Note",
    width: "14%",
    lines: (r) => [value(r.note)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "22%",
    lines: (r) => [
      value(r.status),
      `By ${person(r.crBy)}`,
      `Approved by ${person(r.appBy)}`,
    ],
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  paddingHorizontal: 2,
  paddingVertical: 2,
}));

export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.name ||
  "—";
