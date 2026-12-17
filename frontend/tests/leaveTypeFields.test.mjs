import assert from "node:assert/strict";
import {
  fromType,
  typePayload,
  validateForm,
  yes,
  filterTypes,
} from "../src/pages/leavetype/leaveTypeFields.js";
const form = fromType({
  company: { id: 3 },
  lName: "Annual",
  code: "001",
  days: 0,
  isPaid: "0",
  resetYearly: "1",
  allowNegative: "false",
  status: "pending",
});
assert.equal(form.days, 0);
assert.equal(form.isPaid, false);
assert.equal(form.resetYearly, true);
assert.equal(form.allowNegative, false);
assert.equal(validateForm(form), "");
assert.equal(yes("0"), false);
assert.equal(typePayload(form).get("resetYearly"), "true");
assert.equal(typePayload(form, true).get("resetYearly"), "1");
assert.equal(typePayload(form, true).get("_method"), "PATCH");
assert.equal(typePayload(form).get("code"), "001");
assert.equal(typePayload(form).get("days"), "0");
assert.match(validateForm({ ...form, days: -1 }), /non-negative/);
assert.equal(
  filterTypes([{ ...form, id: 1, company: { id: 3 } }], {
    search: "001",
    company: "3",
    paid: "0",
    status: "pending",
  }).length,
  1
);
console.log(
  "Leave type flags, zero days, code preservation and multipart contracts passed."
);
