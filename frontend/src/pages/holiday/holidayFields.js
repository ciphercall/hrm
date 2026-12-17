import dayjs from "dayjs";
import { value, dateLabel } from "../attendance/attendanceFields.js";
export { value, dateLabel };
export const types = ["Eid", "Govt", "Weekly", "Company", "Other"].map(
  (value) => ({ value, label: value })
);
export const statusOptions = ["approved", "declined"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const holidayName = (row) => row.holidayName || "Holiday";
export const departmentName = (row) =>
  row.department?.name || row.departmentName || "All departments";
export function duration(row) {
  return row.startDate &&
    row.endDate &&
    dayjs(row.startDate).isValid() &&
    dayjs(row.endDate).isValid()
    ? Math.max(
        0,
        dayjs(row.endDate)
          .startOf("day")
          .diff(dayjs(row.startDate).startOf("day"), "day") + 1
      )
    : 0;
}
export const empty = () => ({
  holidayName: "",
  holidayType: "",
  depHoliday: "",
  startDate: "",
  endDate: "",
  description: "",
  status: "",
});
export function fromHoliday(row) {
  return {
    ...empty(),
    holidayName: row.holidayName || "",
    holidayType: row.holidayType || "",
    depHoliday: String(row.department?.id ?? row.depHoliday ?? ""),
    startDate: String(row.startDate || "").slice(0, 10),
    endDate: String(row.endDate || "").slice(0, 10),
    description: row.description || "",
    status: row.status || "",
  };
}
export function holidayPayload(form, edit = false) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const filterDefaults = () => ({
  name: "",
  type: "",
  department: "",
  status: "",
  start: "",
  end: "",
});
export function filterRows(rows, filters) {
  return rows.filter(
    (row) =>
      holidayName(row)
        .toLowerCase()
        .includes(filters.name.trim().toLowerCase()) &&
      (!filters.type || row.holidayType === filters.type) &&
      (!filters.department ||
        String(row.department?.id ?? row.depHoliday ?? "") ===
          filters.department) &&
      (!filters.status ||
        String(row.status).toLowerCase() === filters.status) &&
      (!filters.start ||
        String(row.endDate || "").slice(0, 10) >= filters.start) &&
      (!filters.end || String(row.startDate || "").slice(0, 10) <= filters.end)
  );
}
export const detailFields = [
  {
    key: "description",
    label: "Description",
    value: (row) => value(row.description),
  },
  {
    key: "duration",
    label: "Duration",
    value: (row) => `${duration(row)} days`,
  },
  { key: "department", label: "Department", value: departmentName },
];
export const pdfColumns = [
  {
    key: "holiday",
    label: "Holiday",
    width: "18%",
    lines: (row) => [holidayName(row), `Holiday #${row.id}`],
  },
  {
    key: "type",
    label: "Holiday type",
    width: "8%",
    lines: (row) => [value(row.holidayType)],
  },
  {
    key: "department",
    label: "Department",
    width: "13%",
    lines: (row) => [departmentName(row)],
  },
  {
    key: "start",
    label: "From date",
    width: "14%",
    lines: (row) => [dateLabel(row.startDate)],
  },
  {
    key: "end",
    label: "To date",
    width: "14%",
    lines: (row) => [dateLabel(row.endDate)],
  },
  {
    key: "duration",
    label: "Duration",
    width: "7%",
    lines: (row) => [`${duration(row)} days`],
    align: "center",
  },
  {
    key: "description",
    label: "Description",
    width: "17%",
    lines: (row) => [value(row.description)],
  },
  {
    key: "status",
    label: "Status",
    width: "9%",
    status: true,
    lines: (row) => [value(row.status)],
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 6,
}));
