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
  bazarDepositId: "",
  departmentId: "",
  sectorId: "",
  depType: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
export const empty = () => ({
  departmentId: "",
  sectorId: "",
  depType: "deposit",
  dAmount: "",
  depDate: dayjs().format("YYYY-MM-DD"),
  note: "",
  crBy: "",
  appBy: "",
  status: "",
});
export function validate(form, balance) {
  if (
    !form.departmentId ||
    !form.sectorId ||
    !form.depDate ||
    !dayjs(form.depDate).isValid()
  )
    return "Choose a department, sector and valid date.";
  if (
    !types.some((t) => t.value === form.depType) ||
    form.dAmount === "" ||
    !Number.isFinite(Number(form.dAmount)) ||
    Number(form.dAmount) <= 0
  )
    return "Choose a transaction type and enter a positive amount.";
  if (
    form.depType === "withdraw" &&
    (balance === null || !Number.isFinite(Number(balance)))
  )
    return "Wait for the sector balance before withdrawing.";
  if (form.depType === "withdraw" && Number(form.dAmount) > Number(balance))
    return "Withdrawal amount exceeds the available balance.";
  return "";
}
export function payload(form, edit = false) {
  const result = new FormData();
  for (const key of [
    "departmentId",
    "sectorId",
    "depType",
    "depDate",
    "note",
    "crBy",
    "appBy",
  ])
    result.append(key, form[key] ?? "");
  result.append(
    "dAmount",
    form.depType === "deposit" ? Number(form.dAmount) : -Number(form.dAmount)
  );
  if (edit) result.append("_method", "PATCH");
  else result.append("status", form.status || "");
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
          String(r.depDate).slice(0, 7) === String(row.depDate).slice(0, 7) &&
          String(r.sector?.id ?? r.sectorId) ===
            String(row.sector?.id ?? row.sectorId)
      )
      .reduce((sum, r) => sum + numeric(r.dAmount), 0)
  );
}
export const detailFields = [
  { key: "department", label: "Department", value: departmentName },
  {
    key: "totalDAmount",
    label: "Cumulative amount",
    value: (r) => (r.totalDAmount == null ? "—" : money(r.totalDAmount)),
  },
  { key: "note", label: "Note", value: (r) => value(r.note) },
  { key: "crBy", label: "Created by", value: (r) => person(r.crBy) },
  { key: "appBy", label: "Approved by", value: (r) => person(r.appBy) },
];
const depositPdfColumns = [
  {
    key: "id",
    label: "Deposit / Date",
    width: "12%",
    lines: (r) => [value(r.bazarDepositId || r.id), dateLabel(r.depDate)],
  },
  {
    key: "sector",
    label: "Sector",
    width: "10%",
    lines: (r) => [sectorName(r), `Sector code: ${sectorCodeText(r)}`],
  },
  {
    key: "department",
    label: "Department",
    width: "10%",
    lines: (r) => [departmentName(r)],
  },
  {
    key: "type",
    label: "Type",
    width: "7%",
    lines: (r) => [value(r.depType)],
  },
  {
    key: "amount",
    label: "Amount",
    width: "9%",
    lines: (r) => [money(r.dAmount)],
  },
  {
    key: "cumulative",
    label: "Cumulative amount",
    width: "10%",
    lines: (r) => [r.totalDAmount == null ? "—" : money(r.totalDAmount)],
  },
  {
    key: "monthlyNet",
    label: "Approved monthly net",
    width: "11%",
    lines: (r) => [money(r.displayMonthlyNet)],
  },
  {
    key: "note",
    label: "Note",
    width: "10%",
    lines: (r) => [value(r.note)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "21%",
    lines: (r) => [
      value(r.status),
      `By ${person(r.crBy)}`,
      `Approved by ${person(r.appBy)}`,
    ],
  },
];
export const pdfColumns = depositPdfColumns.map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
