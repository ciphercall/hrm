import assert from "node:assert/strict";
import {
  normalize,
  validate,
  pdfColumns,
} from "@/pages/meal/guestMealFields.js";
const r = normalize({
  data: {
    guestMeals: {
      "2026-10-02": [{ guestId: 1, breakfast: "1", lunch: "2", dinner: "3" }],
      "2026-10-01": [{ guestId: 2, breakfast: 0, lunch: null, dinner: "bad" }],
    },
  },
});
assert.equal(r[0].date, "2026-10-01");
assert.equal(r[0].total, 0);
assert.equal(r[1].total, 6);
assert.deepEqual(normalize({ success: true, data: { guestMeals: {} } }), []);
assert.deepEqual(normalize(null), []);
assert.equal(validate({ startDate: "2026-10-01", endDate: "2026-10-02" }), "");
assert.ok(validate({ startDate: "2026-10-03", endDate: "2026-10-02" }));
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(r[0])));
console.log(
  "Numeric meal totals, zero/missing quantities, empty responses, date sorting and print fields passed."
);
