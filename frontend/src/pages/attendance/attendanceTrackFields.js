import dayjs from "dayjs";
import { dateLabel, value } from "./attendanceFields.js";
import { attendanceKey } from "./employeeCountFields.js";
export const defaults = () => ({
  sector: "",
  employee: "",
  start: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  end: dayjs().format("YYYY-MM-DD"),
});
export const options = ["Present", "Absent", "Leave", "Holiday", "NULL"];
export const normalizeType = (input) =>
  options.find(
    (type) =>
      type.toLowerCase() ===
      String(input ?? "")
        .trim()
        .toLowerCase()
  ) || "NULL";
export const hasLeave = (row) =>
  row.hasLeave === true ||
  row.hasLeave === 1 ||
  row.hasLeave === "1" ||
  String(row.hasLeave).toLowerCase() === "true";
export const normalizeRows = (rows) =>
  (rows || []).map((row, index) => ({
    ...row,
    id: `${row.attendanceId ?? "missing"}-${index}`,
    newVal: normalizeType(row.attType),
  }));
export const changed = (row) => normalizeType(row.attType) !== row.newVal;
export function updatePayload(employeeId, rows) {
  if (!employeeId) throw Error("Load an employee before updating attendance.");
  const edited = rows.filter(changed);
  if (!edited.length)
    throw Error("Choose a different attendance value before updating.");
  for (const row of edited) {
    if (row.attendanceId == null || row.attendanceId === "")
      throw Error("This date has no editable attendance record.");
    if (!options.includes(row.newVal))
      throw Error("Choose a valid attendance value.");
    if (row.newVal === "Leave" && !hasLeave(row))
      throw Error("Leave must exist for this date before it can be selected.");
  }
  return {
    employeeId,
    payload: edited.map((row) => ({
      attendanceId: row.attendanceId,
      attendanceType: row.newVal,
    })),
  };
}
export function totals(rows) {
  const count = { present: 0, absent: 0, leave: 0, holiday: 0, invalid: 0 };
  rows.forEach((row) => count[attendanceKey(row.attType)]++);
  return count;
}
export const pdfColumns = [
  {
    key: "record",
    label: "Attendance ID",
    width: "14%",
    lines: (row) => [value(row.attendanceId)],
  },
  {
    key: "date",
    label: "Date / Day",
    width: "20%",
    lines: (row) => [dateLabel(row.date)],
  },
  {
    key: "current",
    label: "Current attendance",
    width: "20%",
    lines: (row) => [row.attType || "Not recorded"],
  },
  {
    key: "proposed",
    label: "Proposed attendance",
    width: "26%",
    lines: (row) => [changed(row) ? row.newVal : "No change"],
  },
  {
    key: "leave",
    label: "Leave available",
    width: "20%",
    lines: (row) => [hasLeave(row) ? "Yes" : "No"],
  },
].map((column) => ({ ...column, fontSize: 8, paddingVertical: 2 }));
