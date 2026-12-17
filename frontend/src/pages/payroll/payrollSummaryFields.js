import { money, value, monthLabel } from "./payrollFields.js";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
export { money, value, monthLabel };
export const defaults = () => ({ sector: "", month: "", year: "" });
export const months = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
}));
export const summaryFields = [
  ["total_sGross", "Gross salary"],
  ["total_absenceDeduction", "Absence deduction"],
  ["total_punishment", "Punishment"],
  ["total_serviceBill", "Service bill"],
  ["total_providentFund", "Provident fund"],
  ["total_loan", "Loan"],
  ["total_tax", "Tax"],
  ["total_netPay", "Net pay"],
  ["total_messDeposit", "Mess deposit"],
  ["total_others", "Other deductions"],
  ["total_mess", "Meal cost"],
  ["total_netReceivable", "Net receivable"],
];
export const summaryLabel = (row) => {
  const label = sectorLabelOf(row);
  return `${label === "—" ? "Sector" : label} · ${monthLabel(row.month)}`;
};
export const summaryRows = (rows) =>
  rows.map((row, index) => ({
    ...row,
    id: `${row.sectorId ?? index}-${row.month}`,
  }));
export const detailFields = summaryFields.map(([key, label]) => ({
  key,
  label,
  value: (row) => money(row[key]),
}));
export const summaryTotals = (rows) =>
  Object.fromEntries(
    summaryFields.map(([key]) => [
      key,
      rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0),
    ])
  );
export const pdfColumns = [
  {
    key: "group",
    label: "Sector / Month",
    width: "17%",
    lines: (row) => [value(row.sectorName), monthLabel(row.month)],
  },
  {
    key: "gross",
    label: "Gross / Absence",
    width: "15%",
    lines: (row) => [
      `Gross ${money(row.total_sGross)}`,
      `Absence ${money(row.total_absenceDeduction)}`,
    ],
  },
  {
    key: "funds",
    label: "Fund, Loan & Tax",
    width: "16%",
    lines: (row) => [
      `PF ${money(row.total_providentFund)}`,
      `Loan ${money(row.total_loan)}`,
      `Tax ${money(row.total_tax)}`,
    ],
  },
  {
    key: "otherDeductions",
    label: "Other deductions",
    width: "28%",
    lines: (row) => [
      `Service ${money(row.total_serviceBill)} · Punishment ${money(row.total_punishment)}`,
      `Meal ${money(row.total_mess)} · Deposit ${money(row.total_messDeposit)}`,
      `Other ${money(row.total_others)}`,
    ],
  },
  {
    key: "payment",
    label: "Payment totals",
    width: "24%",
    lines: (row) => [
      `Net pay ${money(row.total_netPay)}`,
      `Net receivable ${money(row.total_netReceivable)}`,
    ],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  paddingHorizontal: 3,
  paddingVertical: 3,
}));
export const bulkEditable = [
  ["absenceDeduction", "Absence deduction"],
  ["providentFund", "Provident fund"],
  ["tax", "Tax"],
  ["serviceBill", "Service bill"],
  ["loan", "Loan"],
  ["punishment", "Punishment"],
  ["mess", "Meal cost"],
  ["others", "Other amount"],
  ["othersPayable", "Other payable"],
  ["messDeposit", "Mess deposit"],
];
export function recalculateBulk(row, key, input) {
  const next = { ...row, [key]: input },
    n = (key) => Number(next[key]) || 0;
  next.netSalary = n("sGross") - n("absenceDeduction") - n("providentFund");
  next.netPay =
    next.netSalary - n("tax") - n("serviceBill") - n("loan") - n("punishment");
  next.netReceivable =
    next.netPay -
    n("mess") -
    n("messDeposit") +
    n("others") -
    n("othersPayable");
  for (const key of ["netSalary", "netPay", "netReceivable"])
    next[key] = Math.round(next[key] * 100) / 100;
  return next;
}
export function groupStatus(rows) {
  const statuses = [
    ...new Set(rows.map((row) => String(row.status || "").toLowerCase())),
  ];
  return statuses.length === 1 ? statuses[0] : "mixed";
}
export const groupLocked = (rows) =>
  rows.some((row) => String(row.status).toLowerCase() === "approved");
export const cleanBulkRows = (rows) => rows.map(({ _draftId, ...row }) => row);
