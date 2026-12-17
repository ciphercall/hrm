import assert from "node:assert/strict";
import {
  period,
  format,
  sum,
  pdfColumns,
  fields,
} from "../src/pages/bazar/mealCostFields.js";
assert.equal(period({ year: "2026", month: "1" }), "2026-01");
assert.equal(period({ year: "2026", month: "10" }), "2026-10");
assert.equal(period({ year: "", month: "1" }), "");
assert.equal(period({ year: 2026, month: 13 }), "");
assert.equal(format({ guestCost: 0 }, "guestCost"), "0");
assert.equal(format({}, "guestCost"), "—");
assert.equal(
  sum(
    [{ netMealCost: "20.5" }, { netMealCost: "NaN" }, { netMealCost: -2 }],
    "netMealCost"
  ),
  18.5
);
assert.equal(fields.length, 13);
assert.ok(pdfColumns.every((c) => typeof c.lines === "function"));
assert.ok(pdfColumns.some((c) => c.key === "totalEMPMealCost"));
assert.ok(pdfColumns.some((c) => c.key === "cookCount"));
console.log(
  "Meal cost report period, amounts and complete print columns passed."
);
