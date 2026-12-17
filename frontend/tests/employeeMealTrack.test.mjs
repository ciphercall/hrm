import assert from "node:assert/strict";
import {
  normalize,
  validate,
  pdfColumns,
} from "../src/pages/meal-2" +
  "/employeeMealTrackFields.js";
const r = normalize([
  { date: "2026-10-02", sectorName: "Farm", mealCount: "2" },
  { date: "2026-10-01", sectorName: "Office", mealCount: 0 },
  { date: "2026-10-02", sectorName: "Office", mealCount: "3" },
  { date: "2026-10-02", mealCount: "invalid" },
]);
assert.equal(r[0].date, "2026-10-01");
assert.equal(r[0].total, 0);
assert.equal(r[1].total, 5);
assert.equal(r[1].sectors.length, 3);
assert.deepEqual(normalize(null), []);
assert.ok(
  validate({ employeeId: "", startDate: "2026-10-01", endDate: "2026-10-02" })
);
assert.ok(
  validate({ employeeId: 1, startDate: "2026-10-03", endDate: "2026-10-02" })
);
assert.equal(
  validate({ employeeId: 1, startDate: "2026-10-01", endDate: "2026-10-02" }),
  ""
);
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(r[1])));
console.log(
  "Daily grouping, sorted dates, zero counts, finite totals, date validation and print fields passed."
);
