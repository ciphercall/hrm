import test from "node:test";
import assert from "node:assert/strict";
import {
  counts,
  totalEmployees,
  value,
  editorRows,
  cleanEditorRows,
  employeePdfColumns,
} from "../src/pages/attendance/attendanceFields.js";

test("attendance counts preserve zero and count all four types", () => {
  assert.deepEqual(
    counts([
      { attendanceType: "Present" },
      { attendanceType: "ABSENT" },
      { attendanceType: "Leave" },
      { attendanceType: "Holiday" },
    ]),
    { Present: 1, Absent: 1, Leave: 1, Holiday: 1 }
  );
  assert.equal(
    totalEmployees({
      presentCount: "20",
      absentCount: 0,
      leaveCount: "2",
      holidayCount: 3,
    }),
    25
  );
  assert.equal(value(0), "0");
  assert.equal(value(false), "false");
});
test("editor metadata never replaces persistent row identifiers in update payloads", () => {
  const rows = [
    { id: 100, employeeId: 1, attendanceType: "Leave" },
    { employeeId: 2, attendanceType: "Present" },
  ];
  const edited = editorRows(rows);
  edited[1].inTime = "09:00";
  assert.deepEqual(cleanEditorRows(edited), [
    rows[0],
    { ...rows[1], inTime: "09:00" },
  ]);
});
test("employee print resolves leave names and includes working times", () => {
  const columns = employeePdfColumns({ 2: "Annual leave" });
  assert.deepEqual(
    columns.find((column) => column.key === "leave").lines({ leaveTypeId: 2 }),
    ["Annual leave"]
  );
  assert.deepEqual(
    columns.find((column) => column.key === "overtime").lines({ overTime: 0 }),
    ["0"]
  );
  assert.equal(
    columns.reduce((sum, column) => sum + parseFloat(column.width), 0),
    100
  );
});
