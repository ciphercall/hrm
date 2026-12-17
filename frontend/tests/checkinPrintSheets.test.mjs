import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_DAYS_PER_PAGE,
  rowsPerSheet,
  buildPrintSheets,
} from "../src/pages/attendance/AttendanceHistory/checkinPrintSheets.js";

// 31 day-columns across an A4 landscape sheet is the page contract — never
// reduce it, and keep the per-sheet row thresholds that go with it.
test("MAX_DAYS_PER_PAGE is 31", () => {
  assert.equal(MAX_DAYS_PER_PAGE, 31);
});

test("rowsPerSheet thresholds", () => {
  assert.equal(rowsPerSheet(1), 30);
  assert.equal(rowsPerSheet(7), 30);
  assert.equal(rowsPerSheet(8), 22);
  assert.equal(rowsPerSheet(14), 22);
  assert.equal(rowsPerSheet(15), 16);
  assert.equal(rowsPerSheet(21), 16);
  assert.equal(rowsPerSheet(22), 12);
  assert.equal(rowsPerSheet(31), 12);
});

const datesFrom = (start, count) =>
  Array.from({ length: count }, (_, index) => {
    const date = new Date(`${start}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });

test("60 employees over 31 days is 5 sheets of 12 rows", () => {
  const employees = Array.from({ length: 60 }, (_, index) => ({
    employeeId: index + 1,
  }));
  const dates = datesFrom("2026-10-01", 31);

  const sheets = buildPrintSheets(employees, dates);
  assert.equal(sheets.length, 5);
  assert.equal(sheets[0].totalPages, 5);
  assert.deepEqual(
    sheets.map((sheet) => sheet.page),
    [1, 2, 3, 4, 5]
  );
  for (const sheet of sheets) {
    assert.equal(sheet.rows.length, 12);
    assert.equal(sheet.days.length, 31);
    assert.equal(sheet.totalPages, 5);
  }
  // Every employee lands on exactly one sheet, in order.
  assert.deepEqual(
    sheets.flatMap((sheet) => sheet.rows.map((row) => row.employeeId)),
    employees.map((employee) => employee.employeeId)
  );
});

test("40 days split into a 31-day and a 9-day chunk", () => {
  const employees = Array.from({ length: 20 }, (_, index) => ({
    employeeId: index + 1,
  }));
  const dates = datesFrom("2026-11-01", 40);
  assert.equal(dates[0], "2026-11-01");
  assert.equal(dates[39], "2026-12-10");

  const sheets = buildPrintSheets(employees, dates);
  // 31-day chunk: rowsPerSheet(31) = 12 => 12 + 8 rows on 2 sheets.
  // 9-day chunk: rowsPerSheet(9) = 22 => all 20 rows on 1 sheet.
  assert.equal(sheets.length, 3);
  assert.deepEqual(
    sheets.map((sheet) => sheet.days.length),
    [31, 31, 9]
  );
  assert.deepEqual(
    sheets.map((sheet) => sheet.rows.length),
    [12, 8, 20]
  );
  assert.deepEqual(
    sheets.map((sheet) => sheet.page),
    [1, 2, 3]
  );
  for (const sheet of sheets) {
    assert.equal(sheet.totalPages, 3);
    assert.ok(
      sheet.days.length <= 31,
      `sheet ${sheet.page} has ${sheet.days.length} day columns`
    );
  }
  // The second day chunk starts right after the first one ends.
  assert.equal(sheets[2].days[0], dates[31]);
});

test("empty inputs build no sheets", () => {
  assert.deepEqual(buildPrintSheets([], []), []);
  assert.deepEqual(buildPrintSheets([{ employeeId: 1 }], []), []);
  assert.deepEqual(buildPrintSheets([], datesFrom("2026-10-01", 3)), []);
});
