import dayjs from "dayjs";
import { money, value, dateLabel, person } from "../bazar/bazarFields.js";

/** Resolves an employee's display name from the supported API response shapes. */
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.name ||
  "—";

export const types = [
  "Advanced Salary",
  "Personal Loan",
  "Medical Loan",
  "Travel Loan",
  "Emergency Loan",
  "Provident Fund Loan",
  "Special Consideration Loan",
].map((label) => ({ label, value: label.toLowerCase() }));

export const installments = [
  "Fixed",
  "Monthly Installment - Salary",
  "Monthly Installment - Payment",
].map((label) => ({ label, value: label.toLowerCase() }));

export const statuses = ["Approved", "Ongoing", "Declined", "Pending"].map(
  (label) => ({ label, value: label.toLowerCase() })
);

/** Supplies date-aware defaults for a new loan search and loan form. */
export const defaults = () => ({
  loanId: "",
  employeeId: "",
  loanType: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});

export const empty = () => ({
  employeeId: "",
  loanAddDate: dayjs().format("YYYY-MM-DD"),
  loanApproveDate: "",
  loanType: "",
  amount: "",
  interestPercentage: 0,
  installmentCount: 1,
  deadlineDate: "",
  installmentAmount: "",
  installmentType: "",
  crBy: "",
  appBy: "",
  note: "",
  status: "",
});

/** Calculates the whole-unit installment amount from principal plus interest. */
export function installment(form) {
  const count = Number(form.installmentCount);
  const amount = Number(form.amount);
  const interest = Number(form.interestPercentage);
  const valuesAreValid =
    count > 0 &&
    Number.isFinite(count) &&
    Number.isFinite(amount) &&
    Number.isFinite(interest);

  return valuesAreValid
    ? Math.trunc((amount + (amount * interest) / 100) / count)
    : "";
}

/** Returns the first user-facing validation message for an invalid loan form. */
export function validate(form) {
  if (
    !form.employeeId ||
    !form.loanType ||
    !form.installmentType ||
    !form.loanAddDate ||
    !form.deadlineDate
  ) {
    return "Choose an employee, loan and installment types, and dates.";
  }
  if (form.deadlineDate < form.loanAddDate) {
    return "Deadline must not precede the loan date.";
  }

  const amountIsValid =
    Number.isFinite(Number(form.amount)) && Number(form.amount) > 0;
  const interestIsValid =
    form.interestPercentage !== "" &&
    Number.isFinite(Number(form.interestPercentage)) &&
    Number(form.interestPercentage) >= 0;
  const countIsValid =
    Number.isSafeInteger(Number(form.installmentCount)) &&
    Number(form.installmentCount) > 0;
  const installmentAmountIsValid =
    form.installmentAmount !== "" &&
    Number.isFinite(Number(form.installmentAmount)) &&
    Number(form.installmentAmount) >= 0;

  if (
    !amountIsValid ||
    !interestIsValid ||
    !countIsValid ||
    !installmentAmountIsValid
  ) {
    return "Enter a positive loan amount, positive whole installment count and valid non-negative interest and installment amount.";
  }
  return "";
}

/** Builds the multipart request body expected by the loan create/update endpoints. */
export function payload(form, edit = false) {
  const body = new FormData();
  for (const key of Object.keys(empty())) body.append(key, form[key] ?? "");
  if (edit) body.append("_method", "PATCH");
  return body;
}

/** Defines the field/value mapping shared by details and expanded print output. */
export const detailFields = [
  ["loanApproveDate", "Approved date", (row) => dateLabel(row.loanApproveDate)],
  ["deadlineDate", "Deadline", (row) => dateLabel(row.deadlineDate)],
  [
    "interestPercentage",
    "Interest (%)",
    (row) => value(row.interestPercentage),
  ],
  [
    "installmentCount",
    "Installment count",
    (row) => value(row.installmentCount),
  ],
  [
    "installmentAmount",
    "Installment amount",
    (row) => money(row.installmentAmount),
  ],
  ["installmentType", "Installment type", (row) => value(row.installmentType)],
  ["note", "Note", (row) => value(row.note)],
  ["crBy", "Created by", (row) => person(row.crBy)],
  ["appBy", "Approved by", (row) => person(row.appBy)],
].map(([key, label, getValue]) => ({ key, label, value: getValue }));

/** Defines the column order and text layout used by the loan PDF viewer. */
export const pdfColumns = [
  {
    key: "loan",
    label: "Loan / Date",
    width: 17,
    lines: (row) => [
      value(row.loanId || row.id),
      dateLabel(row.loanAddDate),
      `Deadline ${dateLabel(row.deadlineDate)}`,
    ],
  },
  {
    key: "employee",
    label: "Employee",
    width: 18,
    lines: (row) => [employeeName(row), row.employee?.emp_id || "—"],
  },
  {
    key: "type",
    label: "Type / Amount",
    width: 16,
    lines: (row) => [
      value(row.loanType),
      money(row.amount),
      `Interest ${value(row.interestPercentage)}%`,
    ],
  },
  {
    key: "installments",
    label: "Installments",
    width: 16,
    lines: (row) => [
      `${value(row.installmentCount)} × ${money(row.installmentAmount)}`,
      value(row.installmentType),
    ],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: 16,
    lines: (row) => [
      value(row.status),
      `Approved ${dateLabel(row.loanApproveDate)}`,
      `Created by ${person(row.crBy)}`,
      `Approved by ${person(row.appBy)}`,
    ],
  },
  {
    key: "note",
    label: "Note",
    width: 17,
    lines: (row) => [value(row.note)],
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 3,
}));
