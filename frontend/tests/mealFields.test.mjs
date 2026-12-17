import assert from "node:assert/strict";
import {
  counts,
  rowTotal,
  total,
  cleanRows,
  validOther,
  validateRows,
  editable,
} from "@/pages/meal/mealFields.js";
assert.deepEqual(
  counts([
    { breakfast: "2", lunch: 0, dinner: 3 },
    { breakfast: null, lunch: "1", dinner: 0 },
  ]),
  [2, 1, 3]
);
assert.equal(
  total({
    bTotal: "2",
    lTotal: 1,
    dTotal: 3,
    guestBTotal: 1,
    otherMealsCount: 2,
  }),
  9
);
assert.equal(total({}), 0);
const rows = [
  { id: 8, _key: 23, employeeId: "004", breakfast: "1", lunch: 0, dinner: 2 },
];
assert.equal(rowTotal(rows[0]), 3);
assert.equal(cleanRows(rows)[0].employeeId, "004");
assert.equal(cleanRows(rows)[0].id, 8);
assert.equal("_key" in cleanRows(rows)[0], false);
assert.equal(cleanRows(rows)[0].breakfast, 1);
assert.ok(validateRows([[{ breakfast: -1, lunch: 0, dinner: 0 }]]));
assert.ok(validateRows([[{ breakfast: 1.5, lunch: 0, dinner: 0 }]]));
assert.ok(validateRows([[{ breakfast: 0, lunch: 0, dinner: 0 }]]));
assert.equal(
  validateRows([[{ breakfast: 0, lunch: 0, dinner: 0 }]], false),
  ""
);
assert.equal(
  validOther([
    { name: "", phone: "", breakfast: 0, lunch: 0, dinner: 0 },
    { name: "Other", phone: "0123", breakfast: 1, lunch: 0, dinner: 0 },
  ]).length,
  1
);
assert.equal(editable("2026-09-29", "2026-10-01"), true);
assert.equal(editable("2026-09-29", "2026-10-03"), false);
console.log(
  "Meal totals, quantities, preserved IDs, empty rows and edit window passed."
);

assert.equal(
  validOther([{ name: "", breakfast: -1, lunch: 0, dinner: 0 }]).length,
  1
);
assert.ok(
  validateRows([
    validOther([{ name: "", breakfast: "abc", lunch: 0, dinner: 0 }]),
  ])
);
