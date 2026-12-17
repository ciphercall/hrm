import assert from "node:assert/strict";
import {
  validate,
  payload,
  monthlyTotal,
  pdfColumns,
} from "../src/pages/messdeposit/depositFields.js";
const f = {
  employeeId: 3,
  departmentId: 1,
  sectorId: 2,
  tType: "deposit",
  dAmount: "125.75",
  tDate: "2026-10-08",
  status: "approved",
  crBy: "A",
  appBy: "B",
};
assert.equal(validate(f, null), "");
assert.ok(validate({ ...f, employeeId: "" }));
for (const dAmount of [0, -1, "NaN", ""])
  assert.ok(validate({ ...f, dAmount }));
assert.equal(payload(f).get("dAmount"), "125.75");
const edit = payload({ ...f, tType: "withdraw" }, true);
assert.equal(edit.get("dAmount"), "-125.75");
assert.equal(edit.get("employeeId"), "3");
assert.equal(edit.get("status"), "approved");
assert.equal(edit.get("_method"), "PATCH");
assert.equal(
  monthlyTotal(
    [
      f,
      { ...f, dAmount: -25.75 },
      { ...f, employeeId: 4 },
      { ...f, tDate: "2025-10-08" },
      { ...f, status: "declined" },
    ],
    f
  ),
  100
);
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(f)));
console.log(
  "Mess deposit signed amounts, employee validation, PATCH status preservation, monthly scope and PDF columns passed."
);
