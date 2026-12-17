import assert from "node:assert/strict";
import {
  defaults,
  validateScope,
  validateBonus,
  calculate,
  bonusPayload,
  total,
  money,
} from "../src/pages/bonus/bonusApplyFields.js";
const form = {
  ...defaults(),
  sectorId: "7",
  bonusName: "Eid bonus",
  bonusCategory: "Eid Ul Fitar",
  bonusAmount: "10",
  bonusType: "percentage",
  salaryType: "basic_salary",
};
assert.equal(validateScope(form), "");
assert.equal(validateBonus(form), "");
assert.match(
  validateScope({ ...form, durationValue: "1.5" }),
  /valid duration/
);
const rows = [
  { employeeId: 1, sGross: 200, basics: 100 },
  { employeeId: 2, sGross: 0, basics: 0 },
];
const calculated = calculate(rows, form);
assert.equal(calculated[0].calculatedBonus, 10);
assert.equal(calculated[1].calculatedBonus, 0);
assert.equal(total(calculated), 10);
assert.equal(money(0), "0");
assert.equal(
  calculate(rows, { ...form, bonusType: "flat", bonusAmount: "0" })[0]
    .calculatedBonus,
  0
);
assert.throws(
  () => calculate([{ employeeId: 3, basics: null }], form),
  /Salary is unavailable/
);
assert.match(validateBonus({ ...form, bonusAmount: -1 }), /valid amount/);
const payload = bonusPayload(form, calculated);
assert.equal(payload.sectorId, 7);
assert.equal(payload.employeeData[1].sGross, 0);
assert.equal(payload.employeeData[1].calculatedBonus, 0);
assert.equal(payload.bonusDate, form.referenceDate);
assert.throws(
  () => bonusPayload(form, [{ ...rows[0], calculatedBonus: -1 }]),
  /non-negative/
);
assert.throws(() => bonusPayload(form, []), /Load employees/);
console.log(
  "Bonus eligibility, percentage/flat calculations, zero salaries and payload validation passed."
);
