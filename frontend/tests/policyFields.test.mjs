import assert from "node:assert/strict";
import {
  empty,
  fromPolicy,
  policyPayload,
  params,
  validate,
  yes,
  leaveType,
  target,
  pdfColumns,
  detailFields,
} from "../src/pages/new-leave-policy/policyFields.js";
const form = fromPolicy({
  id: 5,
  LeaveType: { id: 7, lName: "Annual" },
  company: { id: 2 },
  scopeType: "employee",
  employee: { id: 2280, emp_id: "emp-2280", first_name: "Test" },
  active: "0",
  prorataOnJoin: "0",
  monthlyDays: 0,
  monthlyForWorker: 0,
  effectiveFrom: "2026-10-08T00:00:00Z",
});
assert.equal(form.newLeaveTypeId, "7");
assert.equal(form.employeeId, "2280");
assert.equal(form.active, 0);
assert.equal(form.prorataOnJoin, 0);
assert.equal(form.effectiveFrom, "2026-10-08");
const payload = policyPayload(form);
assert.equal(payload.newLeaveTypeId, "7");
assert.equal(payload.monthlyDays, 0);
assert.equal(payload.monthlyForWorker, 0);
assert.equal(payload.yearlyDays, null);
assert.equal("LeaveTypeId" in payload, false);
assert.equal(validate(form), "");
assert.match(validate({ ...form, employeeId: "" }), /target/);
assert.match(validate({ ...form, effectiveTo: "2026-10-07" }), /on or after/);
assert.match(validate({ ...form, monthlyDays: -1 }), /non-negative/);
assert.match(validate({ ...form, probationMonths: 1.5 }), /whole number/);
assert.match(validate(empty()), /leave type/);
assert.deepEqual(
  params({ active: "0", companyId: "2", status: "", limit: 50 }),
  { active: "0", companyId: "2", limit: 50 }
);
assert.equal(yes("0"), false);
assert.equal(yes("1"), true);
const row = {
  id: 5,
  LeaveType: { lName: "Annual" },
  scopeType: "employee",
  employee: { first_name: "Test", emp_id: "emp-001" },
  monthlyDays: 0,
};
assert.equal(leaveType(row), "Annual");
assert.match(target(row), /emp-001/);
for (const column of pdfColumns) assert.ok(Array.isArray(column.lines(row)));
assert.equal(
  detailFields.find((field) => field.key === "monthlyDays").value(row),
  "0"
);
console.log(
  "Policy relation mapping, scalar filters, zero values, payload and validation checks passed."
);
