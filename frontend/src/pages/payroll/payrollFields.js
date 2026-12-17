import {
  employeeName as baseEmployeeName,
  money,
  value,
  dateLabel,
  statusOptions,
} from "../increment/incrementFields.js";
import {
  monthLabel,
  personName,
} from "../provident-fund/providentFundFields.js";
export { money, value, dateLabel, statusOptions, monthLabel, personName };
export const employeeName = (row) => row.employeeName || baseEmployeeName(row);
export const payrollName = (row) =>
  `${employeeName(row)} · ${monthLabel(row.month)}`;
export const filterDefaults = () => ({
  employee: "",
  sector: "",
  serviceBill: "",
  status: "",
});
export const earningFields = [
  ["basics", "Basic"],
  ["houses", "House allowance"],
  ["medicals", "Medical allowance"],
  ["foods", "Food allowance"],
  ["sGross", "Gross salary"],
];
export const deductionFields = [
  ["absentDays", "Absent days"],
  ["absenceDeduction", "Absence deduction"],
  ["providentFund", "Provident fund"],
  ["serviceBill", "Service bill"],
  ["loan", "Loan"],
  ["tax", "Tax"],
  ["punishment", "Punishment"],
  ["mess", "Meal cost"],
  ["messDeposit", "Mess deposit"],
  ["others", "Other deductions"],
];
export const settlementFields = [
  ["netSalary", "Net salary"],
  ["netPay", "Net pay"],
  ["othersPayable", "Other payable"],
  ["adjustment", "Adjustment"],
  ["netReceivable", "Net receivable"],
];
export const detailFields = [
  ...earningFields,
  ...deductionFields,
  ...settlementFields,
]
  .map(([key, label]) => ({ key, label, value: (row) => money(row[key]) }))
  .concat([
    {
      key: "creator",
      label: "Created by",
      value: (row) => personName(row.crBy),
    },
    {
      key: "approver",
      label: "Approved by",
      value: (row) => personName(row.appBy),
    },
    { key: "note", label: "Note", value: (row) => value(row.note) },
  ]);
const payrollIndexMainKeys = new Set([
  "basics",
  "houses",
  "medicals",
  "foods",
  "sGross",
  "netSalary",
  "providentFund",
  "serviceBill",
  "loan",
  "tax",
  "punishment",
  "mess",
  "messDeposit",
  "others",
  "absenceDeduction",
  "netPay",
  "adjustment",
  "netReceivable",
]);
export const payrollIndexDetailFields = detailFields
  .filter((field) => !payrollIndexMainKeys.has(field.key))
  .map((field) => ({
    ...field,
    width:
      field.key === "absentDays"
        ? "12%"
        : field.key === "othersPayable"
          ? "15%"
          : field.key === "creator" || field.key === "approver"
            ? "24%"
            : "25%",
  }));
export const editKeys = [
  "employeeId",
  "sectorId",
  "month",
  ...earningFields.map(([key]) => key),
  ...deductionFields.map(([key]) => key),
  ...settlementFields.map(([key]) => key),
  "crBy",
  "appBy",
  "status",
];
export const createKeys = [
  "employeeId",
  "sectorId",
  "basic",
  "house",
  "medical",
  "food",
  "mess",
  "quarter",
  "absDays",
  "absTk",
  "providentFund",
  "advSalary",
  "punish",
  "serviceBill",
  "tax",
  "loanAdjPf",
  "loanAdjPer",
  "date",
  "paymentMethod",
  "othersPaymentPay",
  "othersPaymentRec",
  "transportAllowance",
  "note",
  "crBy",
  "appBy",
  "status",
];
export const empty = (edit) =>
  Object.fromEntries((edit ? editKeys : createKeys).map((key) => [key, ""]));
export function fromPayroll(row) {
  return {
    ...empty(true),
    ...Object.fromEntries(editKeys.map((key) => [key, row[key] ?? ""])),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
    month: String(row.month || "").slice(0, 7),
    crBy:
      typeof row.crBy === "object" ? (row.crBy?.id ?? "") : (row.crBy ?? ""),
    appBy:
      typeof row.appBy === "object" ? (row.appBy?.id ?? "") : (row.appBy ?? ""),
  };
}
export function payrollPayload(form, edit) {
  const payload = new FormData();
  for (const key of edit ? editKeys : createKeys)
    payload.append(key, form[key] ?? "");
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export function recalculateGenerated(row, key, input) {
  const next = { ...row, [key]: input };
  const n = (key) => Number(next[key]) || 0;
  next.netPay =
    n("netSalary") -
    n("serviceBill") -
    n("tax") -
    n("loan") -
    n("punishment") -
    n("others") -
    n("messDeposit");
  next.netReceivable =
    next.netPay - n("mess") + n("othersPayable") + n("adjustment");
  next.netPay = Math.round(next.netPay * 100) / 100;
  next.netReceivable = Math.round(next.netReceivable * 100) / 100;
  return next;
}
// Generated payroll review-এ যে amount-গুলো সম্পাদনা করা যায় সেগুলো নির্ধারণ করে।
export const generatedEditable = [
  "tax",
  "serviceBill",
  "punishment",
  "others",
  "messDeposit",
  "adjustment",
];
