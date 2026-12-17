import dayjs from "dayjs";
import { value, dateLabel } from "./attendanceFields.js";
export const defaults = () => ({
  employee: "",
  start: "",
  end: dayjs().format("YYYY-MM-DD"),
});
export const attendanceKey = (input) => {
  const key = String(input ?? "")
    .trim()
    .toLowerCase();
  return ["present", "absent", "leave", "holiday"].includes(key)
    ? key
    : "invalid";
};
export function normalizeAttendance(data) {
  const employees = (
    Array.isArray(data) ? data : Object.values(data || {})
  ).filter((item) => item && typeof item === "object");
  const rows = employees.flatMap((employee, employeeIndex) =>
    (Array.isArray(employee.attendanceRecords)
      ? employee.attendanceRecords
      : []
    ).map((record, index) => ({
      ...record,
      id: `${employeeIndex}-${index}`,
      employeeName: employee.employeeName || "Employee",
      employeeCode: employee.empId || employee.emp_id || "",
      employeeId: employee.employeeId ?? employee.employee_id,
      employeeSummary: employee,
    }))
  );
  const totals = { present: 0, absent: 0, leave: 0, holiday: 0, invalid: 0 };
  rows.forEach((row) => totals[attendanceKey(row.attendanceType)]++);
  return { employees, rows, totals };
}
export const typeLabel = (input) =>
  String(input ?? "").trim() || "Not recorded";
export const summaryFields = [
  {
    key: "present",
    label: "Present",
    value: (row) => value(row.employeeSummary.totalPresent),
  },
  {
    key: "absent",
    label: "Absent",
    value: (row) => value(row.employeeSummary.totalAbsent),
  },
  {
    key: "holiday",
    label: "Holidays",
    value: (row) => value(row.employeeSummary.totalHolidays),
  },
  {
    key: "paid",
    label: "Paid leave",
    value: (row) => value(row.employeeSummary.totalPaidLeaves),
  },
  {
    key: "unpaid",
    label: "Unpaid leave",
    value: (row) => value(row.employeeSummary.totalUnpaidLeaves),
  },
];
const colors = {
  present: "#0f766e",
  absent: "#be123c",
  leave: "#a16207",
  holiday: "#7c3aed",
  invalid: "#475569",
};
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "18%",
    lines: (row) => [row.employeeName, value(row.employeeCode)],
  },
  {
    key: "sector",
    label: "Sector",
    width: "14%",
    lines: (row) => [value(row.sectorName)],
  },
  {
    key: "date",
    label: "Date / Day",
    width: "12%",
    lines: (row) => [dateLabel(row.date)],
  },
  {
    key: "attendance",
    label: "Attendance",
    width: "12%",
    lines: (row) => [typeLabel(row.attendanceType)],
    color: (row) => colors[attendanceKey(row.attendanceType)],
  },
  {
    key: "employeeTotals",
    label: "Attendance totals",
    width: "44%",
    lines: (row) => [
      summaryFields
        .map((field) => `${field.label}: ${field.value(row)}`)
        .join(" | "),
    ],
  },
].map((column) => ({
  ...column,
  fontSize: column.key === "employeeTotals" ? 10 : 9,
  headerFontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 2,
}));
