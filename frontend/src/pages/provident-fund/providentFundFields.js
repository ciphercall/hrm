import dayjs from "dayjs";
import {
  employeeName,
  money,
  value,
  dateLabel,
  statusOptions,
} from "../increment/incrementFields.js";
export { employeeName, money, value, dateLabel, statusOptions };
export const fundName = (row) =>
  `${employeeName(row)} · ${monthLabel(row.month)}`;
export const monthLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("MMM YYYY") : "—";
export const personName = (input) =>
  typeof input === "object" ? value(input?.name) : value(input);
export const empty = () => ({
  employeeId: "",
  doj: "",
  startDate: "",
  addDate: "",
  basicSalary: "",
  grossSalary: "",
  percentPf: "",
  wDraw: "",
  crBy: "",
  status: "",
});
export function fromFund(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      Object.keys(empty()).map((key) => [key, row[key] ?? ""])
    ),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    doj: String(row.doj || "").slice(0, 10),
    startDate: String(row.startDate || "").slice(0, 10),
    addDate: String(row.addDate || "").slice(0, 10),
    wDraw: String(row.wDraw || "").slice(0, 10),
    crBy:
      typeof row.crBy === "object" ? (row.crBy?.id ?? "") : (row.crBy ?? ""),
  };
}
export function fundPayload(form) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  payload.append("_method", "PATCH");
  return payload;
}
export function withdrawalAmounts(info, profit) {
  const main =
    (Number(info?.openingBalance) || 0) + (Number(info?.pfAmountTotal) || 0);
  const interest =
    (Number(info?.openingBalanceInterest) || 0) +
    (Number(info?.pfInterestTotal) || 0);
  const reward = (main * (Number(profit) || 0)) / 100;
  return {
    main,
    interest,
    balance: main + interest,
    profit: Math.round(reward),
    total: Math.round(main + interest + reward),
  };
}
export function withdrawalPayload(employeeId, wdrDate, amounts) {
  const payload = new FormData();
  for (const [key, input] of Object.entries({
    employeeId,
    wdrDate,
    closingBalance: amounts.balance,
    closingBalanceProfit: amounts.profit,
    closingBalanceWithProfit: amounts.total,
    month: wdrDate.slice(0, 7),
  }))
    payload.append(key, input);
  return payload;
}
export const filterDefaults = () => ({
  employee: "",
  amount: "",
  status: "",
  start: "",
  end: "",
});
export const detailFields = [
  {
    key: "openingInterest",
    label: "Opening interest",
    value: (row) => money(row.openingBalanceInterest),
  },
  {
    key: "monthlyInterest",
    label: "Monthly interest",
    value: (row) => money(row.monthlyPfInetrest ?? row.monthlyPfInterest),
  },
  {
    key: "base",
    label: "Total base amount",
    value: (row) => money(row.pfAmountTotal),
  },
  {
    key: "interest",
    label: "Total interest",
    value: (row) => money(row.pfInterestTotal),
  },
  {
    key: "closing",
    label: "Closing balance",
    value: (row) => money(row.closingBalance),
  },
  {
    key: "profit",
    label: "Closing profit",
    value: (row) => money(row.closingBalanceProfit),
  },
  {
    key: "withdrawn",
    label: "Withdrawn date",
    value: (row) => dateLabel(row.wdrDate),
  },
  { key: "creator", label: "Created by", value: (row) => personName(row.crBy) },
  {
    key: "approver",
    label: "Approved by",
    value: (row) => personName(row.appBy),
  },
];
