import assert from "node:assert/strict";
import {
  installment,
  validate,
  payload,
  empty,
  pdfColumns,
} from "../src/pages/loan/loanFields.js";
const f = {
  ...empty(),
  employeeId: 3,
  loanType: "personal loan",
  installmentType: "fixed",
  amount: 1000,
  interestPercentage: 10,
  installmentCount: 3,
  installmentAmount: 366,
  deadlineDate: "2026-12-01",
  loanAddDate: "2026-10-01",
  status: "approved",
};
assert.equal(installment(f), 366);
assert.equal(installment({ ...f, installmentCount: 0 }), "");
assert.equal(validate(f), "");
assert.ok(validate({ ...f, amount: "NaN" }));
assert.ok(validate({ ...f, installmentCount: 1.5 }));
assert.ok(validate({ ...f, deadlineDate: "2026-09-01" }));
assert.equal(payload(f, true).get("_method"), "PATCH");
assert.equal(payload(f, true).get("status"), "approved");
assert.equal(payload(f).get("interestPercentage"), "10");
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(f)));
console.log(
  "Installment rounding, zero divisor, amount/date validation, PATCH payload and PDF fields passed."
);
