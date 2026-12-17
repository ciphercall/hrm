import test from "node:test";
import assert from "node:assert/strict";
import {
  summaryTotals,
  recalculateBulk,
  groupLocked,
  groupStatus,
  cleanBulkRows,
} from "../src/pages/payroll/payrollSummaryFields.js";
test("summary totals sum numeric strings and ignore missing values", () => {
  const totals = summaryTotals([
    { total_sGross: "10000.75", total_netReceivable: "9000" },
    { total_sGross: "2000", total_netReceivable: 0 },
    {},
  ]);
  assert.equal(totals.total_sGross, 12000.75);
  assert.equal(totals.total_netReceivable, 9000);
  assert.equal(totals.total_tax, 0);
});
test("bulk edits preserve existing settlement formula and decimal values", () => {
  const row = {
    sGross: 16000,
    absenceDeduction: 0,
    providentFund: 500,
    tax: 300,
    serviceBill: 100,
    loan: 200,
    punishment: 0,
    mess: 500,
    messDeposit: 0,
    others: 0,
    othersPayable: 200,
  };
  const result = recalculateBulk(row, "serviceBill", "200.75");
  assert.equal(result.netSalary, 15500);
  assert.equal(result.netPay, 14799.25);
  assert.equal(result.netReceivable, 14099.25);
  assert.equal(row.serviceBill, 100);
});
test("approved payrolls lock bulk status and save payload excludes draft identifiers", () => {
  assert.equal(
    groupLocked([{ status: "Approved" }, { status: "pending" }]),
    true
  );
  assert.equal(
    groupStatus([{ status: "pending" }, { status: "declined" }]),
    "mixed"
  );
  assert.deepEqual(cleanBulkRows([{ id: 1, _draftId: 0, netPay: 0 }]), [
    { id: 1, netPay: 0 },
  ]);
});
