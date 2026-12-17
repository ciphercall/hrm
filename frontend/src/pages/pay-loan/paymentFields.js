import dayjs from "dayjs";
import { money, value, person, dateLabel } from "../bazar/bazarFields.js";
export { employeeName } from "../loan/loanFields.js";
export const types = ["Cash", "Bank", "bKash", "Rocket", "Nagad"].map(
  (label) => ({ label, value: label })
);
export const defaults = () => ({
  employeeId: "",
  loanId: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
export const empty = () => ({
  employeeId: "",
  loanId: "",
  amount: "",
  date: dayjs().format("YYYY-MM-DD"),
  paymentMethod: "",
  status: "",
});
export function validate(f) {
  if (
    !f.employeeId ||
    !f.loanId ||
    !f.date ||
    !dayjs(f.date).isValid() ||
    !f.paymentMethod
  )
    return "Choose an employee, loan, payment date and payment method.";
  if (
    f.amount === "" ||
    !Number.isFinite(Number(f.amount)) ||
    Number(f.amount) <= 0
  )
    return "Enter a positive payment amount.";
  return "";
}
export function payload(f, edit = false) {
  const body = new FormData();
  for (const key of Object.keys(empty())) body.append(key, f[key] ?? "");
  if (edit) body.append("_method", "PUT");
  return body;
}
export const detailFields = [
  {
    key: "loan",
    label: "Loan ID",
    value: (r) => value(r.loan?.loanId || r.loanId),
  },
  {
    key: "loanType",
    label: "Loan type",
    value: (r) => value(r.loan?.loanType),
  },
  {
    key: "principal",
    label: "Loan amount",
    value: (r) => money(r.loan?.amount),
  },
  { key: "crBy", label: "Created by", value: (r) => person(r.crBy) },
  { key: "appBy", label: "Approved by", value: (r) => person(r.appBy) },
];
export const pdfColumns = [
  {
    key: "payment",
    label: "Payment / Date",
    width: 17,
    fontSize: 10,
    headerFontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    lines: (r) => [String(r.id), dateLabel(r.date)],
  },
  {
    key: "employee",
    label: "Employee",
    width: 18,
    fontSize: 10,
    headerFontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    lines: (r) => [
      [r.employee?.first_name, r.employee?.last_name]
        .filter(Boolean)
        .join(" ") || "—",
      r.employee?.emp_id || "—",
    ],
  },
  {
    key: "loan",
    label: "Loan",
    width: 17,
    fontSize: 10,
    headerFontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    lines: (r) => [value(r.loan?.loanId), value(r.loan?.loanType)],
  },
  {
    key: "loanAmount",
    label: "Loan amount",
    width: 12,
    fontSize: 10,
    headerFontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    lines: (r) => [money(r.loan?.amount)],
  },
  {
    key: "amount",
    label: "Amount / Method",
    width: 16,
    fontSize: 10,
    headerFontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    lines: (r) => [money(r.amount), value(r.paymentMethod)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: 20,
    fontSize: 10,
    headerFontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    lines: (r) => [value(r.status), person(r.crBy), person(r.appBy)],
  },
];
