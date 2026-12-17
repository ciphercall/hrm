import dayjs from "dayjs";
import { value, dateLabel } from "./attendanceFields.js";
const number = (input) => Math.max(0, Number(input) || 0);
export const paidLeave = (row) =>
  Math.max(
    number(row.totalPaidLeaves),
    number(row.totalLeaveTableinfo?.totalQty)
  );
export const availableLeave = (row) =>
  Math.max(
    0,
    number(row.totalEarnedLeave) -
      paidLeave(row) -
      number(row.absentDeductionLeave)
  );
export const incrementSalary = (row, type) =>
  type === "before"
    ? Number(row.beforeIncSalary) || 0
    : type === "after"
      ? Number(row.afterIncSalary) || 0
      : 0;
export const leaveAmount = (row, type) =>
  Math.round((incrementSalary(row, type) / 30) * availableLeave(row));
export const money = (input) => String(Math.round(Number(input) || 0));
export const employeeLabel = (row) => row.employeeName || "Employee";
export const defaults = () => ({
  sector: "",
  department: "",
  designation: "",
  facility: "",
  search: "",
  start: dayjs().startOf("year").format("YYYY-MM-DD"),
  end: dayjs().endOf("year").format("YYYY-MM-DD"),
  salary: "",
  deduction: "0",
  scope: "all",
  unpaid: "1",
});
export function requestParams(filters, page = 1, limit = 50) {
  return {
    start_date: filters.start,
    end_date: filters.end,
    sector_id: filters.sector,
    department_id: filters.department,
    designation_id: filters.designation,
    facility_type: filters.facility,
    search: filters.search.trim(),
    page,
    limit,
    include_records: 0,
    weekend_days: "5,6",
    count_unpaid_in_spent: Number(filters.unpaid || 0),
    attendance_scope: filters.scope || "all",
    absent_deduction:
      Number(filters.deduction) > 0 ? Number(filters.deduction) : undefined,
  };
}
export function normalizeReport(response) {
  const body = response?.data || {},
    data = Array.isArray(body)
      ? body
      : Array.isArray(body.data)
        ? body.data
        : Object.values(body);
  const rows = data.map((row, index) => ({
    ...row,
    id: row.employeeId ?? row.employee_id ?? row.id ?? index + 1,
  }));
  const meta = response?.meta || {};
  return {
    rows,
    meta,
    total: Number(
      meta.total_employees ??
        meta.total ??
        body.total ??
        response?.totalCount ??
        rows.length
    ),
  };
}
export function detailFields(type = "") {
  const fields = [
    ["joining", "Joining date", (row) => dateLabel(row.joiningDate)],
    ["present", "Present", (row) => row.totalPresent ?? 0],
    ["absent", "Absent", (row) => row.totalAbsent ?? 0],
    ["holiday", "Holiday", (row) => row.totalHolidays ?? 0],
    ["holidayDuty", "Holiday duty", (row) => row.holidayDutyPresent ?? 0],
    ["extra", "Extra duty leave", (row) => row.extraDutyLeave ?? 0],
    ["paid", "Paid leave", paidLeave],
    ["unpaid", "Unpaid leave", (row) => row.totalUnpaidLeaves ?? 0],
    ["earned", "Earned leave", (row) => row.totalEarnedLeave ?? 0],
    ["expended", "Expended leave", paidLeave],
    ["deduction", "Absent deduction", (row) => row.absentDeductionLeave ?? 0],
    ["available", "Available leave", availableLeave],
    [
      "dates",
      "Extra duty dates",
      (row) => (row.extraDutyDates || []).map(dateLabel).join(", ") || "—",
    ],
  ];
  if (type)
    fields.push(
      [
        "salary",
        "Increment salary",
        (row) => money(incrementSalary(row, type)),
      ],
      ["amount", "Leave amount", (row) => money(leaveAmount(row, type))]
    );
  return fields.map(([key, label, get]) => ({
    key,
    label,
    value: (row) => value(get(row)),
  }));
}
export function pdfColumns(type = "") {
  const identity = [
    {
      key: "employee",
      label: "Employee",
      width: "16%",
      lines: (row) => [employeeLabel(row)],
      fontSize: 8,
      paddingVertical: 2,
    },
    {
      key: "team",
      label: "Team & Role",
      width: "22%",
      lines: (row) => [
        [value(row.runningSectorName), value(row.runningDepartmentName)]
          .filter(Boolean)
          .join(" | "),
        [value(row.runningDesignationName), value(row.runningFacilityType)]
          .filter(Boolean)
          .join(" · "),
      ],
      fontSize: 8,
      paddingVertical: 2,
    },
    {
      key: "joining",
      label: "Joining date",
      width: "10%",
      lines: (row) => [dateLabel(row.joiningDate)],
      fontSize: 8,
      paddingVertical: 2,
    },
  ];
  const metrics = [
    ["present", "Present", (row) => row.totalPresent ?? 0],
    ["absent", "Absent", (row) => row.totalAbsent ?? 0],
    ["holiday", "Holiday", (row) => row.totalHolidays ?? 0],
    ["duty", "Holiday duty", (row) => row.holidayDutyPresent ?? 0],
    ["extra", "Extra duty leave", (row) => row.extraDutyLeave ?? 0],
    ["paid", "Paid leave", paidLeave],
    ["unpaid", "Unpaid leave", (row) => row.totalUnpaidLeaves ?? 0],
    ["earned", "Earned leave", (row) => row.totalEarnedLeave ?? 0],
    ["expended", "Expended leave", paidLeave],
    ["deduction", "Absent deduction", (row) => row.absentDeductionLeave ?? 0],
    ["available", "Available leave", availableLeave],
  ];
  if (type)
    metrics.push(
      [
        "salary",
        "Increment salary",
        (row) => money(incrementSalary(row, type)),
      ],
      ["amount", "Leave amount", (row) => money(leaveAmount(row, type))]
    );
  const shortHeaders = {
    duty: "HD",
    extra: "EDL",
    unpaid: "UL",
    earned: "EL",
    expended: "Exp. L",
    deduction: "AD",
    available: "AL",
  };
  const metricWeight = (key) =>
    shortHeaders[key] ? 60 : key === "salary" || key === "amount" ? 100 : 80;
  const totalWeight = metrics.reduce((sum, [key]) => sum + metricWeight(key), 0);
  return [
    ...identity,
    ...metrics.map(([key, label, get]) => ({
      key,
      label,
      headerLabel: shortHeaders[key] || label,
      width: `${(52 * metricWeight(key)) / totalWeight}%`,
      lines: (row) => [value(get(row))],
      fontSize: 7.5,
      paddingHorizontal: 3,
      paddingVertical: 2,
      align: "center",
    })),
  ].map((column) => ({
    ...column,
    fontSize: column.fontSize || 8,
    paddingHorizontal: column.paddingHorizontal ?? 4,
    paddingVertical: column.paddingVertical ?? 5,
  }));
}
