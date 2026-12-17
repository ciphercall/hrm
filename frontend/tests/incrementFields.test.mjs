import test from "node:test";
import assert from "node:assert/strict";
import {
  fromIncrement,
  incrementPayload,
  facilityFields,
  newSalary,
  money,
} from "../src/pages/increment/incrementFields.js";
test("increment edit retains recorded salary and approval data including zeros", () => {
  const form = fromIncrement({
    employee: { id: 2 },
    company: { id: 3 },
    sector: { id: 4 },
    designation: { id: 5 },
    currSalary: 20000,
    incAmount: 2500,
    totalSalary: 22500,
    serviceBill: 0,
    crBy: "Admin",
    appBy: "Manager",
    status: "approved",
    incDate: "2026-10-01T00:00:00",
  });
  const payload = incrementPayload(form, true);
  for (const [key, expected] of Object.entries({
    employeeId: "2",
    companyId: "3",
    sectorId: "4",
    newDeg: "5",
    currSalary: "20000",
    totalSalary: "22500",
    serviceBill: "0",
    crBy: "Admin",
    appBy: "Manager",
    status: "approved",
    incDate: "2026-10-01",
    _method: "PATCH",
  }))
    assert.equal(payload.get(key), expected);
  assert.equal(payload.getAll("_method").length, 1);
  assert.equal(incrementPayload(form).has("_method"), false);
});
test("salary calculations preserve decimal increments and zero values", () => {
  assert.equal(
    newSalary({ currSalary: "10000", incAmount: "1000.75" }),
    11000.75
  );
  assert.equal(newSalary({ currSalary: "0", incAmount: "0" }), 0);
  assert.equal(money(0), "0");
});
test("employee facility fields retain zero salary service bill and reject missing facilities", () => {
  const fields = facilityFields({
    facility: {
      designation: {
        id: 1,
        name: "Worker",
        department: { name: "Production" },
      },
      company: { id: 2 },
      sector: { id: 3 },
      sGross: 0,
      serviceBill: 0,
      jDate: "2025-01-01T00:00:00",
    },
  });
  assert.equal(fields.currSalary, 0);
  assert.equal(fields.serviceBill, 0);
  assert.equal(fields.jDate, "2025-01-01");
  assert.equal(fields.companyId, "2");
  assert.equal(fields.currDeg, "Worker · Production");
  assert.throws(() => facilityFields({}), /facility information/);
});
