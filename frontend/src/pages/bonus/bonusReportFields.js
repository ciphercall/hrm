import dayjs from "dayjs";
export { money, dateLabel, categories, types } from "./bonusApplyFields.js";
export const text = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.name ||
  "Employee";
export const sectorName = (row) => row.sectorName || row.sector?.name || "—";
export const sectorId = (row) => String(row.sectorId ?? row.sector?.id ?? "");
export const defaults = () => ({
  employee: "",
  sector: "",
  category: "",
  type: "",
  status: "",
  from: "",
  to: dayjs().format("YYYY-MM-DD"),
});
export const statuses = ["approved", "pending", "declined"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const validate = (filters) =>
  filters.from && filters.to && filters.from > filters.to
    ? "End date must be on or after Start date."
    : "";
export function filterRows(rows, filters) {
  return rows.filter(
    (row) =>
      (!filters.employee || String(row.employee?.id) === filters.employee) &&
      (!filters.sector || sectorId(row) === filters.sector) &&
      (!filters.category || row.bonus_category === filters.category) &&
      (!filters.type || row.bonus_type === filters.type) &&
      (!filters.status ||
        String(row.status).toLowerCase() === filters.status) &&
      (!filters.from ||
        String(row.bonus_date || "").slice(0, 10) >= filters.from) &&
      (!filters.to || String(row.bonus_date || "").slice(0, 10) <= filters.to)
  );
}
export const amountTotal = (rows, summary = false) =>
  rows.reduce((sum, row) => {
    const amount = Number(summary ? row.total_amount : row.amount);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);
export const groupKey = (row) =>
  JSON.stringify([String(row.bonus_date || "").slice(0, 10), sectorId(row)]);
export const groupLink = (row) =>
  `/bonus-sum-view?${new URLSearchParams({ bonus_date: row.bonus_date || "", sectorId: sectorId(row) }).toString()}`;
export const detailFields = [
  {
    key: "gross",
    label: "Gross salary",
    value: (row) => text(row.gross_salary),
  },
  {
    key: "basic",
    label: "Basic salary",
    value: (row) => text(row.basic_salary),
  },
  { key: "creator", label: "Created by", value: (row) => text(row.crby) },
  { key: "approver", label: "Approved by", value: (row) => text(row.appby) },
  {
    key: "payment",
    label: "Payment method",
    value: (row) => text(row.employeeFacility?.paymentMethod),
  },
  {
    key: "empStatus",
    label: "Employee status",
    value: (row) => text(row.employee?.emp_status),
  },
];
export function pdfColumns(summary = false) {
  return [
    {
      key: "identity",
      label: summary ? "Sector" : "Employee / Sector",
      width: summary ? "28%" : "18%",
      lines: (row) =>
        summary
          ? [sectorName(row)]
          : [employeeName(row), text(row.employee?.emp_id), sectorName(row)],
    },
    {
      key: "bonus",
      label: "Bonus",
      width: summary ? "28%" : "14%",
      lines: (row) => [
        text(row.bonus_name),
        text(row.bonus_category),
        text(row.bonus_type),
      ],
    },
    {
      key: "date",
      label: "Date",
      width: summary ? "18%" : "9%",
      lines: (row) => [text(row.bonus_date)],
    },
    ...(!summary
      ? [
          {
            key: "salary",
            label: "Salary",
            width: "12%",
            lines: (row) => [
              `Gross: ${text(row.gross_salary)}`,
              `Basic: ${text(row.basic_salary)}`,
            ],
          },
          {
            key: "employment",
            label: "Payment / employee status",
            width: "14%",
            lines: (row) => [
              `Payment: ${text(row.employeeFacility?.paymentMethod)}`,
              `Employee: ${text(row.employee?.emp_status)}`,
            ],
          },
          {
            key: "approval",
            label: "Created / approved by",
            width: "15%",
            lines: (row) => [
              `Created: ${text(row.crby)}`,
              `Approved: ${text(row.appby)}`,
            ],
          },
        ]
      : []),
    {
      key: "amount",
      label: summary ? "Total amount" : "Amount",
      width: summary ? "14%" : "10%",
      lines: (row) => [text(summary ? row.total_amount : row.amount)],
    },
    {
      key: "status",
      label: "Status",
      width: summary ? "12%" : "8%",
      lines: (row) => [text(row.status)],
    },
  ];
}
export const csvRows = (rows, summary = false) =>
  rows.map((row) => ({
    ...(summary
      ? {}
      : {
          Employee: employeeName(row),
          "Employee ID": row.employee?.emp_id,
          "Gross salary": row.gross_salary,
          "Basic salary": row.basic_salary,
        }),
    Sector: sectorName(row),
    "Bonus name": row.bonus_name,
    Category: row.bonus_category,
    Type: row.bonus_type,
    Date: row.bonus_date,
    Amount: summary ? row.total_amount : row.amount,
    Status: row.status,
  }));
