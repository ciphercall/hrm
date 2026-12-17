import assert from "node:assert/strict";
import { transform, pdfColumns } from "@/pages/meal/mealCostSummaryFields.js";
assert.equal(transform({}, "2026-02").rows.length, 0);
const r = transform(
  {
    a: {
      empName: "A",
      counts: { "2026-02-02": 3, "2026-02-01": 0 },
      totalMeals: 4,
      avgCost: 12.6,
      otherSectorMeals: { totalMeals: 2, sectorMeals: { Farm: 2 } },
    },
    b: { empName: "B", counts: { "2026-02-03": 5 }, avgCost: 10 },
    c: { empName: "C", totalMeals: 0, avgCost: 99 },
  },
  "2026-02"
);
assert.equal(r.headers.length, 28);
assert.equal(r.rows[0].history[0], 0);
assert.equal(r.rows[0].history[1], 3);
assert.equal(r.rows[1].history[2], 5);
assert.equal(r.rows[0].amount, 50);
assert.equal(r.rows[1].amount, 50);
assert.equal(r.rows[2].amount, 0);
assert.equal(r.rows[0].other, 2);
assert.equal(r.rows[0].breakdown, "Farm: 2");
assert.equal(
  r.rows.reduce((s, r) => s + r.amount, 0),
  100
);
for (const c of pdfColumns(r.headers))
  assert.ok(Array.isArray(c.lines(r.rows[0])));
console.log(
  "Empty reports, date alignment, server meal totals, per-employee rates, rounding, zero amounts and other-sector breakdown passed."
);
