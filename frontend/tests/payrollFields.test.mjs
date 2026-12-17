import test from "node:test";
import assert from "node:assert/strict";
import {
  fromPayroll,
  payrollPayload,
  recalculateGenerated,
  empty,
} from "../src/pages/payroll/payrollFields.js";
test("payroll edit preserves zero amounts salary totals approval and signed adjustment", () => {
  const form = fromPayroll({
    employee: { id: 2 },
    sector: { id: 3 },
    month: "2026-10-01",
    basics: 10000,
    absentDays: 0,
    absenceDeduction: 0,
    netSalary: 15500,
    adjustment: -20,
    status: "approved",
    crBy: "Admin",
    appBy: "Manager",
  });
  form.absenceDeduction = "500.75";
  const payload = payrollPayload(form, true);
  assert.equal(payload.get("employeeId"), "2");
  assert.equal(payload.get("sectorId"), "3");
  assert.equal(payload.get("month"), "2026-10");
  assert.equal(payload.get("absentDays"), "0");
  assert.equal(payload.get("absenceDeduction"), "500.75");
  assert.equal(payload.get("netSalary"), "15500");
  assert.equal(payload.get("adjustment"), "-20");
  assert.equal(payload.get("status"), "approved");
  assert.equal(payload.getAll("_method").length, 1);
});
test("manual create retains original create API keys", () => {
  const payload = payrollPayload(
    { ...empty(false), basic: "10000.75", employeeId: "2", date: "2026-10-07" },
    false
  );
  assert.equal(payload.get("basic"), "10000.75");
  assert.equal(payload.has("basics"), false);
  assert.equal(payload.has("_method"), false);
});
test("generation adjustments keep existing deduction and settlement formula with decimals", () => {
  const row = {
    netSalary: 15500,
    serviceBill: 100,
    tax: 300,
    loan: 200,
    punishment: 0,
    others: 0,
    messDeposit: 0,
    mess: 500,
    othersPayable: 200,
    adjustment: 0,
  };
  const result = recalculateGenerated(row, "serviceBill", "200.75");
  assert.equal(result.netPay, 14799.25);
  assert.equal(result.netReceivable, 14499.25);
  assert.equal(result.netSalary, 15500);
  assert.equal(row.serviceBill, 100);
});
