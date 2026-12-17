import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeAttendance,
  attendanceKey,
  typeLabel,
  summaryFields,
} from "../src/pages/attendance/employeeCountFields.js";
test("employee attribution and counts survive object-keyed mixed attendance results", () => {
  const report = normalizeAttendance({
    8: {
      employeeId: 8,
      employeeName: "First employee",
      totalPaidLeaves: 0,
      attendanceRecords: [
        { attendanceType: " Present " },
        { attendanceType: "Absent" },
        { attendanceType: null },
      ],
    },
    9: {
      employeeId: 9,
      employeeName: "Second employee",
      attendanceRecords: [
        { attendanceType: "LEAVE" },
        { attendanceType: "Holiday" },
        { attendanceType: "Unknown" },
      ],
    },
  });
  assert.equal(report.rows.length, 6);
  assert.equal(report.rows[3].employeeName, "Second employee");
  assert.equal(new Set(report.rows.map((row) => row.id)).size, 6);
  assert.deepEqual(report.totals, {
    present: 1,
    absent: 1,
    leave: 1,
    holiday: 1,
    invalid: 2,
  });
  assert.equal(
    summaryFields.find((field) => field.key === "paid").value(report.rows[0]),
    "0"
  );
});
test("empty attendance and unknown values remain explicit", () => {
  assert.equal(normalizeAttendance([]).rows.length, 0);
  assert.equal(attendanceKey(""), "invalid");
  assert.equal(attendanceKey(false), "invalid");
  assert.equal(typeLabel(null), "Not recorded");
});
