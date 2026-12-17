import dayjs from "dayjs";
export const text = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
export const minutes = (value) => {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const count = Math.max(0, Math.round(Number(value)));
  return count >= 60
    ? `${Math.floor(count / 60)}h ${count % 60}m`
    : `${count}m`;
};
export const dateLabel = (value) =>
  value && dayjs(value).isValid()
    ? dayjs(value).format("DD MMM YYYY · ddd")
    : "—";
export const dateTime = (value) =>
  value && dayjs(value).isValid()
    ? dayjs(value).format("DD MMM YYYY HH:mm")
    : "—";
export const defaults = () => ({
  sectorId: "",
  employeeId: "",
  dateFrom: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  dateTo: dayjs().format("YYYY-MM-DD"),
  officeStart: "09:00",
  toleranceMinutes: "15",
});
export function validateFilters(form) {
  if (
    !form.dateFrom ||
    !form.dateTo ||
    !dayjs(form.dateFrom).isValid() ||
    !dayjs(form.dateTo).isValid()
  )
    return "Choose valid From and To dates.";
  if (form.dateTo < form.dateFrom)
    return "To date must be on or after From date.";
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.officeStart))
    return "Use a valid office start time in HH:mm format.";
  const tolerance = Number(form.toleranceMinutes);
  if (
    form.toleranceMinutes === "" ||
    !Number.isInteger(tolerance) ||
    tolerance < 0 ||
    tolerance > 720
  )
    return "Tolerance must be a whole number from 0 to 720 minutes.";
  return "";
}
export const requestParams = (form, page = 1, perPage = 100) => ({
  startDate: form.dateFrom,
  endDate: form.dateTo,
  sectorId: form.sectorId || null,
  employeeIds: form.employeeId ? [form.employeeId] : undefined,
  officeStart: form.officeStart,
  toleranceMinutes: Number(form.toleranceMinutes),
  page,
  perPage,
});
export const employeeLabel = (row) =>
  `${text(row.employeeName)} · ID ${text(row.employeeId)}`;
export const attendanceKind = (row) =>
  String(row.attendanceType || "").toLowerCase();
export const late = (row) =>
  attendanceKind(row) !== "holiday" &&
  (Number(row.lateMinutes || 0) > 0 || Number(row.dynamicLateMinutes || 0) > 0);
export const summaryLines = (row) =>
  [
    ["Present", "presentCount"],
    ["Absent", "absentCount"],
    ["Leave", "leaveCount"],
    ["Holiday", "holidayCount"],
  ].map(([label, key]) => `${label}: ${row.summary?.[key] ?? 0}`);
// Check-in breakdown keys provided per employee summary by the team/history APIs.
// The four required entries always render; "Other" only renders when it has a count.
export const checkInBreakdownFields = [
  {
    key: "zktecoHikvisionCheckInCount",
    label: "ZK/Hikvision",
    type: "zkteco",
    required: true,
  },
  {
    key: "mobileCheckInCount",
    label: "Mobile",
    type: "mobile",
    required: true,
  },
  {
    key: "outSectorCheckInCount",
    label: "Out-sector",
    type: "out-sector",
    required: true,
  },
  {
    key: "incompleteAttendanceCount",
    label: "Incomplete",
    type: "incomplete",
    required: true,
  },
  {
    key: "otherCheckInCount",
    label: "Other",
    type: "other",
    required: false,
  },
];
export const checkInBreakdownLabels = checkInBreakdownFields.map(
  (field) => field.label
);
// Accepts an employee row (with `summary`) or a bare summary object.
const breakdownSource = (row) => {
  if (!row || typeof row !== "object") return {};
  const summary = row.summary;
  return summary && typeof summary === "object" ? summary : row;
};
export const checkInBreakdownCount = (row, key) =>
  Number(breakdownSource(row)[key]) || 0;
export const checkInBreakdownEntries = (row) =>
  checkInBreakdownFields
    .filter(
      (field) => field.required || checkInBreakdownCount(row, field.key) > 0
    )
    .map(({ key, label, type }) => ({
      key,
      label,
      type,
      count: checkInBreakdownCount(row, key),
    }));
export const checkInBreakdownLines = (row) =>
  checkInBreakdownEntries(row).map((entry) => `${entry.label}: ${entry.count}`);
export const checkInBreakdownSummary = (row) =>
  checkInBreakdownLines(row).join(" · ");
// Compact two-line print cells keep the summary PDF dense without dropping data.
export const summaryEmployeeLines = (row) => [
  employeeLabel(row),
  `${text(row.designationName)} · Joined ${dateLabel(row.joiningDate)}`,
];
export const summaryBreakdownCompactLines = (row) => {
  const entries = checkInBreakdownEntries(row);
  return [entries.slice(0, 3), entries.slice(3)]
    .filter((group) => group.length)
    .map((group) =>
      group.map((entry) => `${entry.label}: ${entry.count}`).join(" · ")
    );
};
export const summaryAttendanceCompactLines = (row) => {
  const summary = row?.summary ?? {};
  const present = summary.presentCount ?? 0;
  const absent = summary.absentCount ?? 0;
  const leave = summary.leaveCount ?? 0;
  const holiday = summary.holidayCount ?? 0;
  return [
    `Present: ${present} · Absent: ${absent}`,
    `Leave: ${leave} · Holiday: ${holiday}`,
  ];
};
// Per-column fontSize / paddingHorizontal / paddingVertical / headerFontSize /
// align / lineLabels are honored by TablePdfDocument.jsx for dense printing.
export const summaryPdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "27%",
    lines: summaryEmployeeLines,
    lineLabels: ["Employee", "Designation · Joined"],
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  {
    key: "days",
    label: "Working days",
    width: "7%",
    value: (row) => row.summary?.totalWorkingDays ?? 0,
    align: "center",
    fontSize: 7.5,
    headerFontSize: 6.5,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  {
    key: "breakdown",
    label: "Check-in Breakdown",
    width: "25%",
    lines: summaryBreakdownCompactLines,
    lineLabels: ["ZK · Mobile · Out-sector", "Incomplete · Other"],
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  {
    key: "time",
    label: "Working time",
    width: "10%",
    value: (row) => minutes(row.summary?.totalWorkingMinutes),
    align: "center",
    fontSize: 7.5,
    headerFontSize: 6.5,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  {
    key: "late",
    label: "Late count",
    width: "6%",
    value: (row) => row.summary?.lateCount ?? 0,
    align: "center",
    fontSize: 7.5,
    headerFontSize: 6.5,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  {
    key: "attendance",
    label: "Attendance",
    width: "25%",
    lines: summaryAttendanceCompactLines,
    lineLabels: ["Present · Absent", "Leave · Holiday"],
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
];
export const flattenDaily = (employees) =>
  employees.flatMap((employee) =>
    (employee.dailyRows?.length ? employee.dailyRows : [{}]).map(
      (row, index) => ({
        ...row,
        id: `${employee.employeeId}-${row.date || index}`,
        employee,
        employeeName: employee.employeeName,
        employeeId: employee.employeeId,
      })
    )
  );
export const dailyPdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "24%",
    lines: (row) => [
      employeeLabel(row.employee),
      text(row.employee.designationName),
    ],
    align: "left",
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  {
    key: "date",
    label: "Date",
    width: "18%",
    value: (row) => dateLabel(row.date),
    align: "center",
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  {
    key: "in",
    label: "In / Out",
    width: "26%",
    lines: (row) => [dateTime(row.inTime), dateTime(row.outTime)],
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  {
    key: "work",
    label: "Work",
    width: "14%",
    value: (row) => minutes(row.workMinutes),
    align: "center",
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  {
    key: "type",
    label: "Attendance / Late",
    width: "18%",
    lines: (row) => [
      text(row.attendanceType),
      late(row)
        ? `Late: ${Math.max(Number(row.lateMinutes) || 0, Number(row.dynamicLateMinutes) || 0)}m`
        : "",
    ],
    align: "center",
    fontSize: 7,
    headerFontSize: 6.5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
];
export const dailyDetailFields = [
  {
    key: "workingDays",
    label: "Working days",
    value: (row) => row.employee.summary?.totalWorkingDays ?? 0,
  },
  {
    key: "workingTime",
    label: "Total working time",
    value: (row) => minutes(row.employee.summary?.totalWorkingMinutes),
  },
  {
    key: "lateCount",
    label: "Late count",
    value: (row) => row.employee.summary?.lateCount ?? 0,
  },
  {
    key: "checkInBreakdown",
    label: "Check-in breakdown",
    value: (row) => checkInBreakdownSummary(row.employee),
  },
  {
    key: "attendance",
    label: "Attendance summary",
    value: (row) => summaryLines(row.employee).join(" · "),
  },
];
export const csvRows = (employees) =>
  employees.map((row) => ({
    Employee: row.employeeName,
    "Employee ID": row.employeeId,
    Designation: row.designationName,
    "Joining date": row.joiningDate,
    "Working days": row.summary?.totalWorkingDays ?? 0,
    "ZK/Hikvision check-ins": checkInBreakdownCount(
      row,
      "zktecoHikvisionCheckInCount"
    ),
    "Mobile check-ins": checkInBreakdownCount(row, "mobileCheckInCount"),
    "Out-sector check-ins": checkInBreakdownCount(row, "outSectorCheckInCount"),
    "Incomplete attendances": checkInBreakdownCount(
      row,
      "incompleteAttendanceCount"
    ),
    "Other check-ins": checkInBreakdownCount(row, "otherCheckInCount"),
    "Working time": minutes(row.summary?.totalWorkingMinutes),
    "Late count": row.summary?.lateCount ?? 0,
    Present: row.summary?.presentCount ?? 0,
    Absent: row.summary?.absentCount ?? 0,
    Leave: row.summary?.leaveCount ?? 0,
    Holiday: row.summary?.holidayCount ?? 0,
  }));
