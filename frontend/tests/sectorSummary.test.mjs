import test from "node:test";
import assert from "node:assert/strict";
import {
  attendanceDates,
  buildSectorSummary,
  summaryPrintColumns,
} from "../src/pages/attendance/sectorSummaryFields.js";

test("date range includes both ends across month and leap-year boundaries", () => {
  assert.deepEqual(attendanceDates("2024-02-28", "2024-03-01"), [
    "2024-02-28",
    "2024-02-29",
    "2024-03-01",
  ]);
  assert.deepEqual(attendanceDates("2026-10-07", "2026-10-07"), ["2026-10-07"]);
  for (const range of [
    ["", ""],
    ["bad", "2026-10-07"],
    ["2026-10-08", "2026-10-07"],
  ])
    assert.deepEqual(attendanceDates(...range), []);
});

test("merged records normalize timestamps, preserve employee identities and count only recorded days", () => {
  const dates = attendanceDates("2026-09-30", "2026-10-02");
  const rows = buildSectorSummary(
    [
      {
        date: "2026-09-30T12:00:00",
        attendance: [{ empId: 1, empName: "Joy", attendanceType: "Present" }],
      },
      {
        date: "2026-09-30",
        attendance: [
          { empId: "1", empName: "Joy", attendanceType: "Present" },
          { empId: 2, empName: "Ali", attendanceType: "Absent" },
        ],
      },
      {
        date: "2026-10-01",
        attendance: [{ empId: 1, empName: "Joy", attendanceType: "Holiday" }],
      },
      {
        date: "2026-10-02",
        attendanceDetails: [{ empId: 1, attendanceType: "Leave" }],
      },
      {
        date: "2026-10-03",
        attendance: [{ empId: 1, attendanceType: "Absent" }],
      },
    ],
    dates
  );
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => String(row.empId)), ["1", "2"]);
  assert.deepEqual(rows[0].totals, { P: 1, A: 0, L: 1, H: 1 });
  assert.deepEqual(rows[1].totals, { P: 0, A: 1, L: 0, H: 0 });
  assert.equal(rows[1].days["2026-10-01"], undefined);
  const columns = summaryPrintColumns(dates);
  assert.equal(columns.length, 9);
  assert.equal(columns[0].label, "SN");
  assert.deepEqual(rows.map((row) => row.serial), [1, 2]);
  assert.deepEqual(columns[0].lines(rows[1]), ["2"]);
  assert.equal(columns[2].label, "30 Sep");
  assert.equal(columns[3].label, "01 Oct");
  assert.deepEqual(columns[3].lines(rows[1]), ["—"]);
});
