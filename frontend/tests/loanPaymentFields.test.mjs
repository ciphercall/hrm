import assert from "node:assert/strict";
import {
  empty,
  validate,
  payload,
  pdfColumns,
} from "../src/pages/pay-loan/paymentFields.js";
const f = {
  ...empty(),
  employeeId: 3,
  loanId: 7,
  amount: "125.75",
  paymentMethod: "bKash",
  status: "approved",
};
assert.equal(validate(f), "");
for (const amount of ["", 0, -1, "NaN"]) assert.ok(validate({ ...f, amount }));
assert.ok(validate({ ...f, loanId: "" }));
assert.equal(payload(f, true).get("_method"), "PUT");
assert.equal(payload(f, true).get("loanId"), "7");
assert.equal(payload(f, true).get("status"), "approved");
assert.equal(payload(f).get("paymentMethod"), "bKash");
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(f)));
console.log(
  "Positive payment validation, loan selection, PUT payload, status/method preservation and PDF fields passed."
);
