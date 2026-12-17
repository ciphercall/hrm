import assert from "node:assert/strict";
import { transform, pdfColumns } from "@/pages/meal/sectorSummaryFields.js";
const report = transform(
  {
    employee1: {
      empName: "Test Employee",
      counts: { "2026-02-01": 0, "2026-02-02": "3", "2026-02-03": "invalid" },
      otherSectorMeals: "2",
    },
    employee2: { empName: "Outsider", outsider: true },
  },
  "2026-02"
);
assert.equal(report.headers.length, 28);
assert.equal(transform({}, "2024-02").headers.length, 29);
assert.equal(report.rows[0].history[0], 0);
assert.equal(report.rows[0].history[3], "—");
assert.equal(report.rows[0].total, 3);
assert.equal(report.rows[0].other, 2);
assert.equal(report.rows[1].total, 0);
assert.deepEqual(pdfColumns(report.headers)[1].lines(report.rows[1]), [
  "Outsider",
  "Outsider",
]);
assert.equal(pdfColumns(report.headers).length, 32);
console.log(
  "Month length, leap year, zero/missing counts, finite totals, outsider and PDF columns passed."
);
