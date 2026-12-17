import assert from "node:assert/strict";
import {
  defaults,
  validateFilters,
  requestParams,
  minutes,
  late,
  flattenDaily,
  summaryLines,
  summaryEmployeeLines,
  summaryBreakdownCompactLines,
  summaryAttendanceCompactLines,
  summaryPdfColumns,
  dailyPdfColumns,
  dailyDetailFields,
  csvRows,
  checkInBreakdownFields,
  checkInBreakdownLabels,
  checkInBreakdownCount,
  checkInBreakdownEntries,
  checkInBreakdownLines,
  checkInBreakdownSummary,
} from "../src/pages/attendance/teamAttendanceFields.js";
const form = {
  ...defaults(),
  dateFrom: "2026-10-01",
  dateTo: "2026-10-08",
  officeStart: "09:00",
  toleranceMinutes: "0",
  employeeId: "123",
  sectorId: "7",
};
assert.equal(validateFilters(form), "");
assert.match(validateFilters({ ...form, dateTo: "2026-09-30" }), /on or after/);
assert.match(
  validateFilters({ ...form, officeStart: "24:10" }),
  /valid office/
);
assert.match(
  validateFilters({ ...form, toleranceMinutes: "1.2" }),
  /whole number/
);
assert.match(validateFilters({ ...form, toleranceMinutes: "721" }), /720/);
assert.deepEqual(requestParams(form, 2, 50), {
  startDate: "2026-10-01",
  endDate: "2026-10-08",
  sectorId: "7",
  employeeIds: ["123"],
  officeStart: "09:00",
  toleranceMinutes: 0,
  page: 2,
  perPage: 50,
});
assert.equal(minutes(133.4), "2h 13m");
assert.equal(minutes(0), "0m");
assert.equal(minutes("bad"), "—");
assert.equal(late({ attendanceType: "holiday", lateMinutes: 30 }), false);
assert.equal(late({ attendanceType: "present", dynamicLateMinutes: 5 }), true);
const employees = [
  {
    employeeId: 1,
    employeeName: "Test",
    summary: { presentCount: 0 },
    dailyRows: [{ date: "2026-10-01", workMinutes: 133 }],
  },
];
const daily = flattenDaily(employees);
assert.equal(daily.length, 1);
assert.equal(daily[0].employee, employees[0]);
assert.equal(flattenDaily([{ employeeId: 2 }]).length, 1);
assert.equal(summaryLines(employees[0])[0], "Present: 0");
for (const column of dailyPdfColumns)
  assert.ok(column.lines?.(daily[0]) || column.value?.(daily[0]));

// ---- Check-in breakdown (ZK/Hikvision, Mobile, Out-sector, Incomplete, Other)
const breakdownRow = {
  employeeId: 9,
  employeeName: "Breakdown Test",
  designationName: "Operator",
  joiningDate: "2026-01-05",
  summary: {
    zktecoHikvisionCheckInCount: 12,
    mobileCheckInCount: 3,
    outSectorCheckInCount: 1,
    incompleteAttendanceCount: 2,
    otherCheckInCount: 4,
    totalWorkingDays: 20,
    totalWorkingMinutes: 9600,
  },
};
assert.deepEqual(
  checkInBreakdownFields.map((field) => [field.key, field.label]),
  [
    ["zktecoHikvisionCheckInCount", "ZK/Hikvision"],
    ["mobileCheckInCount", "Mobile"],
    ["outSectorCheckInCount", "Out-sector"],
    ["incompleteAttendanceCount", "Incomplete"],
    ["otherCheckInCount", "Other"],
  ]
);
assert.deepEqual(checkInBreakdownLabels, [
  "ZK/Hikvision",
  "Mobile",
  "Out-sector",
  "Incomplete",
  "Other",
]);
assert.deepEqual(
  checkInBreakdownEntries(breakdownRow).map((entry) => entry.label),
  ["ZK/Hikvision", "Mobile", "Out-sector", "Incomplete", "Other"]
);
assert.deepEqual(
  checkInBreakdownEntries(breakdownRow).map((entry) => entry.count),
  [12, 3, 1, 2, 4]
);
// The helper reads a bare summary object as well as an employee row.
assert.deepEqual(
  checkInBreakdownEntries(breakdownRow.summary).map((entry) => entry.count),
  [12, 3, 1, 2, 4]
);
// Missing summary keys fall back to 0 and "Other" is dropped at 0.
assert.deepEqual(
  checkInBreakdownEntries(employees[0]).map((entry) => entry.label),
  ["ZK/Hikvision", "Mobile", "Out-sector", "Incomplete"]
);
assert.deepEqual(
  checkInBreakdownEntries({
    summary: { ...breakdownRow.summary, otherCheckInCount: 0 },
  }).map((entry) => entry.label),
  ["ZK/Hikvision", "Mobile", "Out-sector", "Incomplete"]
);
assert.deepEqual(
  checkInBreakdownEntries(null).map((entry) => entry.count),
  [0, 0, 0, 0]
);
assert.equal(checkInBreakdownCount(breakdownRow, "mobileCheckInCount"), 3);
assert.equal(checkInBreakdownCount({}, "incompleteAttendanceCount"), 0);
assert.deepEqual(checkInBreakdownLines(breakdownRow), [
  "ZK/Hikvision: 12",
  "Mobile: 3",
  "Out-sector: 1",
  "Incomplete: 2",
  "Other: 4",
]);
assert.equal(
  checkInBreakdownSummary({ summary: { mobileCheckInCount: 2 } }),
  "ZK/Hikvision: 0 · Mobile: 2 · Out-sector: 0 · Incomplete: 0"
);

// ---- Summary PDF columns: Check-in Breakdown sits between days and time
assert.deepEqual(
  summaryPdfColumns.map((column) => column.key),
  ["employee", "days", "breakdown", "time", "late", "attendance"]
);
assert.deepEqual(
  summaryPdfColumns.map((column) => column.label),
  [
    "Employee",
    "Working days",
    "Check-in Breakdown",
    "Working time",
    "Late count",
    "Attendance",
  ]
);
const breakdownIndex = summaryPdfColumns.findIndex(
  (column) => column.label === "Check-in Breakdown"
);
assert.equal(summaryPdfColumns[breakdownIndex - 1].label, "Working days");
assert.equal(summaryPdfColumns[breakdownIndex + 1].label, "Working time");
const summaryWidth = summaryPdfColumns.reduce(
  (sum, column) => sum + parseFloat(column.width),
  0
);
assert.ok(
  Math.abs(summaryWidth - 100) < 0.001,
  `summary columns must total 100%, got ${summaryWidth}%`
);
// ---- Summary PDF columns: compact two-line cells + dense typography
assert.deepEqual(
  summaryPdfColumns[breakdownIndex].lines(breakdownRow),
  summaryBreakdownCompactLines(breakdownRow)
);
const summaryAttendanceRow = {
  ...breakdownRow,
  summary: {
    ...breakdownRow.summary,
    presentCount: 18,
    absentCount: 1,
    leaveCount: 0,
    holidayCount: 1,
  },
};
// Employee cell: label line + designation/joined line.
const employeeColumn = summaryPdfColumns.find(
  (column) => column.key === "employee"
);
assert.deepEqual(employeeColumn.lines(breakdownRow), [
  "Breakdown Test · ID 9",
  "Operator · Joined 05 Jan 2026 · Mon",
]);
assert.deepEqual(
  employeeColumn.lines(breakdownRow),
  summaryEmployeeLines(breakdownRow)
);
assert.equal(employeeColumn.lines(breakdownRow).length, 2);
// Breakdown cell: first three counters on line 1, incomplete/other on line 2.
const compactBreakdown = summaryPdfColumns[breakdownIndex].lines(breakdownRow);
assert.equal(compactBreakdown.length, 2);
assert.equal(
  compactBreakdown[0],
  "ZK/Hikvision: 12 · Mobile: 3 · Out-sector: 1"
);
assert.equal(compactBreakdown[1], "Incomplete: 2 · Other: 4");
assert.equal(
  compactBreakdown.join(" · "),
  "ZK/Hikvision: 12 · Mobile: 3 · Out-sector: 1 · Incomplete: 2 · Other: 4"
);
// "Other" is dropped from the compact cell when its count is 0.
const noOtherBreakdown = summaryBreakdownCompactLines({
  summary: { ...breakdownRow.summary, otherCheckInCount: 0 },
});
assert.deepEqual(noOtherBreakdown, [
  "ZK/Hikvision: 12 · Mobile: 3 · Out-sector: 1",
  "Incomplete: 2",
]);
assert.equal(noOtherBreakdown.length, 2);
// Missing summary keys fall back to 0 while still printing both lines.
assert.deepEqual(summaryBreakdownCompactLines(employees[0]), [
  "ZK/Hikvision: 0 · Mobile: 0 · Out-sector: 0",
  "Incomplete: 0",
]);
// Attendance cell: two lines carrying all four counters.
const attendanceColumn = summaryPdfColumns.find(
  (column) => column.key === "attendance"
);
const compactAttendance = attendanceColumn.lines(summaryAttendanceRow);
assert.equal(compactAttendance.length, 2);
assert.equal(compactAttendance[0], "Present: 18 · Absent: 1");
assert.equal(compactAttendance[1], "Leave: 0 · Holiday: 1");
assert.deepEqual(
  compactAttendance,
  summaryAttendanceCompactLines(summaryAttendanceRow)
);
assert.deepEqual(summaryAttendanceCompactLines({}), [
  "Present: 0 · Absent: 0",
  "Leave: 0 · Holiday: 0",
]);
// Every summary column carries the density knobs TablePdfDocument reads.
for (const column of summaryPdfColumns) {
  for (const key of [
    "fontSize",
    "headerFontSize",
    "paddingHorizontal",
    "paddingVertical",
  ])
    assert.equal(
      typeof column[key],
      "number",
      `${column.key} column must define a numeric ${key}`
    );
}
assert.deepEqual(employeeColumn.lineLabels, [
  "Employee",
  "Designation · Joined",
]);
assert.deepEqual(summaryPdfColumns[breakdownIndex].lineLabels, [
  "ZK · Mobile · Out-sector",
  "Incomplete · Other",
]);
assert.deepEqual(attendanceColumn.lineLabels, [
  "Present · Absent",
  "Leave · Holiday",
]);
// No legacy per-counter `fields`: TablePdfViewer derives the picker's two
// grouped line fields from the compact `lines` + `lineLabels`.
assert.equal(summaryPdfColumns[breakdownIndex].fields, undefined);
for (const column of summaryPdfColumns)
  assert.ok(
    column.lines?.(breakdownRow)?.length || column.value?.(breakdownRow) != null
  );
// Daily detail columns use the same density props.
for (const column of dailyPdfColumns) {
  assert.equal(column.fontSize, 7);
  assert.equal(column.headerFontSize, 6.5);
  assert.equal(column.paddingHorizontal, 4);
  assert.equal(column.paddingVertical, 2);
}
assert.equal(
  dailyPdfColumns.find((column) => column.key === "employee").align,
  "left"
);
for (const key of ["date", "work", "type"])
  assert.equal(
    dailyPdfColumns.find((column) => column.key === key).align,
    "center"
  );

// ---- Daily detail fields carry the breakdown summary line
const breakdownDetail = dailyDetailFields.find(
  (field) => field.key === "checkInBreakdown"
);
assert.equal(breakdownDetail.label, "Check-in breakdown");
assert.equal(
  breakdownDetail.value({ employee: breakdownRow }),
  "ZK/Hikvision: 12 · Mobile: 3 · Out-sector: 1 · Incomplete: 2 · Other: 4"
);
for (const field of dailyDetailFields)
  assert.ok(field.value({ employee: employees[0] }) != null);

// ---- CSV export gains the breakdown columns
const csv = csvRows([breakdownRow])[0];
assert.deepEqual(Object.keys(csv), [
  "Employee",
  "Employee ID",
  "Designation",
  "Joining date",
  "Working days",
  "ZK/Hikvision check-ins",
  "Mobile check-ins",
  "Out-sector check-ins",
  "Incomplete attendances",
  "Other check-ins",
  "Working time",
  "Late count",
  "Present",
  "Absent",
  "Leave",
  "Holiday",
]);
assert.equal(csv["ZK/Hikvision check-ins"], 12);
assert.equal(csv["Mobile check-ins"], 3);
assert.equal(csv["Out-sector check-ins"], 1);
assert.equal(csv["Incomplete attendances"], 2);
assert.equal(csv["Other check-ins"], 4);
assert.equal(csv["Working time"], "160h 0m");
const [emptyCsv] = csvRows([employees[0]]);
assert.equal(emptyCsv["ZK/Hikvision check-ins"], 0);
assert.equal(emptyCsv["Out-sector check-ins"], 0);
assert.equal(emptyCsv["Other check-ins"], 0);
