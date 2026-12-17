import { value, dateLabel } from "../attendance/attendanceFields.js";
import { money } from "../payroll/payrollFields.js";
export { value, dateLabel, money };
export const defaults = () => ({ employee: "", start: "", end: "" });
export const snapshot = (row) => row.facilityDetails || {};
export function employeeName(row) {
  if (row.employeeNameID) return row.employeeNameID;
  const employee = row.employee || snapshot(row).employee || {};
  const name =
    [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
    employee.employeeName;
  return (
    [name, employee.emp_id || employee.empId].filter(Boolean).join(" · ") ||
    "Employee"
  );
}
export const person = (input) =>
  input && typeof input === "object"
    ? input.name ||
      [input.first_name, input.last_name].filter(Boolean).join(" ") ||
      value(input.id)
    : value(input);
const amountKeys = [
  "mobileBill",
  "sGross",
  "basics",
  "houses",
  "medicals",
  "foods",
  "mess",
  "quarter",
  "serviceBill",
  "tax",
  "others",
  "othersPayable",
];
export const snapshotFields = [
  ["companyName", "Company"],
  ["sectorName", "Sector"],
  ["designationName", "Designation"],
  ["departmentName", "Department"],
  ["shiftName", "Shift"],
  ["employeeType", "Employee type"],
  ["fDate", "Facility date"],
  ["jDate", "Joining date"],
  ["mobileBill", "Mobile bill"],
  ["probationPeriod", "Probation period"],
  ["sGross", "Gross salary"],
  ["basics", "Basic salary"],
  ["houses", "House allowance"],
  ["medicals", "Medical allowance"],
  ["foods", "Food allowance"],
  ["mess", "Meal cost"],
  ["quarter", "Quarter"],
  ["serviceBill", "Service bill"],
  ["loanF", "Loan available"],
  ["tax", "Tax"],
  ["others", "Others"],
  ["othersPayable", "Other payable"],
  ["note", "Note"],
].map(([key, label]) => ({
  key,
  label,
  value: (row) => {
    const input = snapshot(row)[key];
    return input == null || input === ""
      ? "—"
      : ["fDate", "jDate"].includes(key)
        ? dateLabel(input)
        : amountKeys.includes(key)
          ? money(input)
          : typeof input === "boolean"
            ? input
              ? "Yes"
              : "No"
            : value(input);
  },
}));
export const detailFields = snapshotFields;
const mainTableSnapshotKeys = new Set([
  "companyName",
  "sectorName",
  "designationName",
  "departmentName",
  "shiftName",
  "sGross",
]);
export const collapseDetailFields = detailFields.filter(
  (field) => !mainTableSnapshotKeys.has(field.key)
);
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "18%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [employeeName(row), "Ledger #" + row.id],
  },
  {
    key: "transfer",
    label: "Transfer",
    width: "9%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.transferId), dateLabel(row.transferDate)],
  },
  {
    key: "increment",
    label: "Increment",
    width: "9%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.incrementId), dateLabel(row.incrementDate)],
  },
  {
    key: "company",
    label: "Company",
    width: "14%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(snapshot(row).companyName)],
  },
  {
    key: "shift",
    label: "Shift",
    width: "10%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(snapshot(row).shiftName)],
  },
  {
    key: "facility",
    label: "Facility snapshot",
    width: "22%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [
      value(snapshot(row).sectorName),
      value(snapshot(row).designationName),
      value(snapshot(row).departmentName),
      "Gross " +
        (snapshot(row).sGross == null ? "—" : money(snapshot(row).sGross)),
    ],
  },
  {
    key: "status",
    label: "Status / Creator",
    width: "18%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.status), "By " + person(row.crBy)],
  },
];
export function ledgerTotals(rows) {
  return rows.reduce(
    (total, row) => ({
      transfers: total.transfers + (row.transferId ? 1 : 0),
      increments: total.increments + (row.incrementId ? 1 : 0),
    }),
    { transfers: 0, increments: 0 }
  );
}
