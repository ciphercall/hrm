import dayjs from "dayjs";
import { sectorLabelOf } from '../../utils/sectorDisplay.js';
export const value = (input) =>
  input == null || input === "" ? "—" : String(input);
export const dateLabel = (input) =>
  input && dayjs(input).isValid()
    ? dayjs(input).format("DD MMM YYYY · ddd")
    : "—";
export const sectorName = (row) => sectorLabelOf(row);
export const shiftName = (row) => row.shift?.shiftName || row.shiftName || "";
export const recordLabel = (row) =>
  `${sectorName(row) || "Attendance"} · ${dateLabel(row.date)}`;
export const attendanceSummarySections = (row) => [
  {
    title: "Attendance summary",
    fields: [
      ["Present", row.presentCount],
      ["Absent", row.absentCount],
      ["Leave", row.leaveCount],
      ["Holiday", row.holidayCount],
    ].map(([label, input]) => ({ label, value: value(input) })),
  },
  {
    title: "Schedule & approval",
    fields: [
      ["Date", dateLabel(row.date)],
      ["Shift", shiftName(row)],
      ["Created by", row.crBy],
      ["Approved by", row.appBy],
    ].map(([label, input]) => ({ label, value: value(input) })),
  },
];
export const statusOptions = ["approved", "declined", "pending"].map(
  (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })
);
export const attendanceTypes = ["Present", "Absent", "Leave", "Holiday"];
export const editorRows = (rows) =>
  rows.map((row, index) => ({
    ...row,
    id: index + 1,
    _index: index,
    _sourceId: row.id,
  }));
export const cleanEditorRows = (rows) =>
  rows.map(({ id, _index, _sourceId, ...row }) =>
    _sourceId == null ? row : { ...row, id: _sourceId }
  );
export function counts(rows = []) {
  return Object.fromEntries(
    attendanceTypes.map((type) => [
      type,
      rows.filter(
        (row) => String(row.attendanceType).toLowerCase() === type.toLowerCase()
      ).length,
    ])
  );
}
export const totalEmployees = (row) =>
  ["presentCount", "absentCount", "leaveCount", "holidayCount"].reduce(
    (sum, key) => sum + (Number(row[key]) || 0),
    0
  );
export const detailFields = [
  {
    key: "employees",
    label: "Employees",
    value: (row) => value(totalEmployees(row)),
  },
  { key: "created", label: "Created by", value: (row) => value(row.crBy) },
  { key: "approved", label: "Approved by", value: (row) => value(row.appBy) },
];
export const pdfColumns = [
  {
    key: "assignment",
    label: "Sector / Shift",
    width: "27%",
    lines: (row) => [
      value(sectorName(row)),
      value(shiftName(row)),
      `Attendance #${row.id}`,
    ],
  },
  {
    key: "date",
    label: "Date",
    width: "12%",
    lines: (row) => [dateLabel(row.date)],
  },
  {
    key: "present",
    label: "Present",
    width: "8%",
    lines: (row) => [value(row.presentCount)],
    color: () => "#0f766e",
  },
  {
    key: "absent",
    label: "Absent",
    width: "8%",
    lines: (row) => [value(row.absentCount)],
    color: () => "#be123c",
  },
  {
    key: "leave",
    label: "Leave",
    width: "8%",
    lines: (row) => [value(row.leaveCount)],
    color: () => "#a16207",
  },
  {
    key: "holiday",
    label: "Holiday",
    width: "8%",
    lines: (row) => [value(row.holidayCount)],
    color: () => "#7c3aed",
  },
  {
    key: "employees",
    label: "Employees",
    width: "8%",
    lines: (row) => [value(totalEmployees(row))],
  },
  {
    key: "status",
    label: "Status / Owner",
    width: "21%",
    lines: (row) => [
      value(row.status),
      `By ${value(row.crBy)}`,
      `Approved by ${value(row.appBy)}`,
    ],
  },
];
export function employeePdfColumns(leaveTypes = {}) {
  return [
    {
      key: "employee",
      label: "Employee",
      width: "26%",
      lines: (row) => [value(row.empName), value(row.empId)],
    },
    {
      key: "in",
      label: "In time",
      width: "10%",
      lines: (row) => [value(row.inTime)],
    },
    {
      key: "out",
      label: "Out time",
      width: "10%",
      lines: (row) => [value(row.outTime)],
    },
    {
      key: "overtime",
      label: "Overtime (hours)",
      width: "12%",
      lines: (row) => [value(row.overTime)],
    },
    {
      key: "attendance",
      label: "Attendance",
      width: "13%",
      lines: (row) => [value(row.attendanceType)],
    },
    {
      key: "leave",
      label: "Leave type",
      width: "13%",
      lines: (row) => [value(leaveTypes[row.leaveTypeId] ?? row.leaveTypeId)],
    },
    {
      key: "meditation",
      label: "Meditation",
      width: "16%",
      lines: (row) => [value(row.meditation)],
    },
  ];
}
