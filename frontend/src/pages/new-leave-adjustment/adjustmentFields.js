import {
  defaults as stockDefaults,
  requestParams as stockParams,
  loadAllStocks,
  text,
  employeeName,
  leaveType,
} from "../new-leave-stock/stockFields.js";
export {
  text,
  employeeName,
  employeeLabel,
  leaveType,
  dateLabel,
  validate,
  stockPagination,
} from "../new-leave-stock/stockFields.js";
export const statuses = ["pending", "approved", "declined"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const defaults = () => ({ ...stockDefaults(), status: "" });
export function requestParams(filters, page = 1, limit = 50) {
  const base = stockParams(filters, page, limit);
  const { startDate, endDate, ...rest } = base;
  return {
    ...rest,
    status: filters.status,
    fromDate: startDate,
    toDate: endDate,
  };
}
export async function loadAllAdjustments(service, filters, signal) {
  return loadAllStocks(
    {
      getAllPaginated: async (base, config) => {
        const { startDate, endDate, ...rest } = base;
        return service.getAllPaginated(
          {
            ...rest,
            status: filters.status,
            fromDate: startDate,
            toDate: endDate,
          },
          config
        );
      },
    },
    filters,
    signal
  );
}
export const empty = () => ({
  employeeId: "",
  newLeaveYearId: "",
  newLeaveTypeId: "",
  adjustmentDays: "",
  reason: "",
});
export function fromAdjustment(row) {
  return {
    ...empty(),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    newLeaveYearId: String(row.newLeaveYear?.id ?? row.newLeaveYearId ?? ""),
    newLeaveTypeId: String(row.newLeaveType?.id ?? row.newLeaveTypeId ?? ""),
    adjustmentDays: row.adjustmentDays ?? "",
    reason: row.reason ?? "",
  };
}
export function validateForm(form) {
  if (!form.employeeId || !form.newLeaveYearId || !form.newLeaveTypeId)
    return "Choose an employee, leave year and leave type.";
  if (
    String(form.adjustmentDays).trim() === "" ||
    !Number.isFinite(Number(form.adjustmentDays))
  )
    return "Enter valid adjustment days. Positive and negative values are allowed.";
  return "";
}
export function adjustmentPayload(form, edit = false) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const detailFields = [
  { key: "id", label: "Adjustment ID", value: (row) => text(row.id) },
  { key: "reason", label: "Reason", value: (row) => text(row.reason) },
  {
    key: "adjuster",
    label: "Adjusted by",
    value: (row) => text(row.adjustedBy),
  },
  { key: "creator", label: "Created by", value: (row) => text(row.crBy) },
  { key: "approver", label: "Approved by", value: (row) => text(row.appBy) },
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "25%",
    lines: (row) => [
      employeeName(row),
      `ID: ${text(row.employee?.emp_id)}`,
      `Adjustment #: ${text(row.id)}`,
    ],
  },
  {
    key: "leave",
    label: "Year / Leave type",
    width: "23%",
    lines: (row) => [text(row.newLeaveYear?.year), leaveType(row)],
  },
  {
    key: "days",
    label: "Adjustment days",
    width: "12%",
    lines: (row) => [text(row.adjustmentDays)],
  },
  {
    key: "reason",
    label: "Reason / Adjusted by",
    width: "22%",
    lines: (row) => [text(row.reason), `Adjusted by ${text(row.adjustedBy)}`],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "18%",
    lines: (row) => [
      text(row.status),
      `By ${text(row.crBy)}`,
      `Approved by ${text(row.appBy)}`,
    ],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 2,
}));
export const totalDays = (rows) =>
  rows.reduce((sum, row) => sum + (Number(row.adjustmentDays) || 0), 0);
export const csvRows = (rows) =>
  rows.map((row) => ({
    "Adjustment ID": row.id,
    Employee: employeeName(row),
    "Employee ID": row.employee?.emp_id,
    "Leave year": row.newLeaveYear?.year,
    "Leave type": leaveType(row),
    "Adjustment days": row.adjustmentDays,
    Reason: row.reason,
    "Adjusted by": row.adjustedBy,
    "Created by": row.crBy,
    "Approved by": row.appBy,
    Status: row.status,
  }));
