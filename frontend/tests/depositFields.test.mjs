import assert from "node:assert/strict";
import {
  validate,
  payload,
  monthlyTotal,
} from "../src/pages/bazardeposit/depositFields.js";
const form = {
  departmentId: 1,
  sectorId: 2,
  depType: "deposit",
  dAmount: "125.75",
  depDate: "2026-10-08",
  note: "Test",
  crBy: "A",
  appBy: "B",
  status: "",
};
assert.equal(validate(form, null), "");
assert.equal(payload(form).get("dAmount"), "125.75");
assert.equal(payload(form).get("status"), "");
const withdraw = { ...form, depType: "withdraw" };
assert.equal(validate(withdraw, 126), "");
assert.ok(validate(withdraw, 125));
assert.ok(validate(withdraw, null));
assert.ok(validate({ ...form, dAmount: "NaN" }, 100));
assert.ok(validate({ ...form, dAmount: -1 }, 100));
assert.ok(validate({ ...form, dAmount: 0 }, 100));
const edit = payload(withdraw, true);
assert.equal(edit.get("dAmount"), "-125.75");
assert.equal(edit.get("_method"), "PATCH");
assert.equal(edit.has("status"), false);
assert.equal(edit.get("crBy"), "A");
assert.equal(edit.get("appBy"), "B");
const row = {
  sectorId: 2,
  depDate: "2026-10-08",
  status: "approved",
  dAmount: 100,
};
assert.equal(
  monthlyTotal(
    [
      row,
      { ...row, dAmount: -20 },
      { ...row, depDate: "2025-10-08", dAmount: 500 },
      { ...row, status: "declined", dAmount: 200 },
      { ...row, sectorId: 3, dAmount: 400 },
    ],
    row
  ),
  80
);
console.log(
  "Deposit and withdrawal validation, signed amount, PATCH payload and monthly totals passed."
);
