import { money, monthLabel, value } from "./payrollFields";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";

// Bank salary report-এ দেখানো fields ও formatted values দেয়।
export const bankFields = [
  ["sectorName", "Sector"],
  ["sectorCode", "Sector code"],
  ["month", "Month"],
  ["bankName", "Bank name"],
  ["bankBranch", "Bank branch"],
  ["accountHolder", "Account holder"],
  ["accountNo", "Account number"],
  ["routingNo", "Routing number"],
  ["basics", "Basic salary"],
  ["sGross", "Gross salary"],
  ["netReceivable", "Net receivable"],
  ["paymentMethod", "Payment method"],
].map(([key, label]) => ({
  key,
  label,
  value: (row) =>
    ["basics", "sGross", "netReceivable"].includes(key)
      ? money(row[key])
      : key === "month"
        ? monthLabel(row[key])
        : key === "sectorName"
          ? sectorLabelOf(row)
          : value(row[key]),
}));

// Bank payroll report-এর table PDF column width নির্ধারণ করে।
export const bankPdfColumns = bankFields.map((field) => ({
  key: field.key,
  label: field.label,
  value: field.value,
  width: ["accountHolder", "sectorName"].includes(field.key)
    ? 13
    : ["accountNo", "bankName"].includes(field.key)
      ? 10
      : 8,
  fontSize: 8,
  ...(field.key === "sectorName" ? { totalLabel: true } : {}),
  ...(["basics", "sGross", "netReceivable"].includes(field.key)
    ? {
        total: (rows) =>
          money(rows.reduce((sum, row) => sum + (Number(row[field.key]) || 0), 0)),
      }
    : {}),
}));

// Search/reset-এর default state-এ multi-sector selection-সহ filters রাখে।
export const bankPayrollDefaults = () => ({
  sectors: [],
  month: "",
  year: "",
  paymentMethod: "",
});
