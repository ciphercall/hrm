import assert from "node:assert/strict";
import {
  normalize,
  changes,
  validateRows,
  payload,
} from "@/pages/meal/individualMealFields.js";
const rows = normalize([
  { mealId: 7, date: "2026-10-01", breakfast: 1, lunch: 2, dinner: 0 },
  { mealId: 8, date: "2026-10-02" },
]);
assert.equal(changes(rows).length, 0);
rows[0].newBreakfast = "3";
assert.equal(changes(rows).length, 1);
assert.deepEqual(payload(44, rows), {
  employeeId: 44,
  payload: [{ mealId: 7, breakfast: 3, lunch: 2, dinner: 0 }],
});
assert.equal(validateRows(rows), "");
for (const v of ["", -1, 1.5, "NaN"])
  assert.ok(validateRows([{ ...rows[0], newLunch: v }]));
assert.ok(validateRows([{ ...rows[0], mealId: null }]));
console.log(
  "Changed-only payload, loaded employee ID, numeric quantities, zero values and invalid edits passed."
);
