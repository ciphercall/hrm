import test from "node:test";
import assert from "node:assert/strict";
import {
  fromBank,
  bankPayload,
  employeeLabel,
} from "../src/pages/bank-list/bankFields.js";
test("bank account edit preserves identifiers, leading zeros and approval", () => {
  const row = {
    employee: { id: 5, first_name: "Test", last_name: "User", emp_id: "emp-5" },
    bankName: "Bank & Co",
    bankBranch: "Main",
    accountHolder: "Test User",
    accountNo: "001234",
    routingNo: "009876",
    crBy: { id: 9, name: "Admin" },
    status: "approved",
    note: "Note",
  };
  const form = fromBank(row);
  const payload = bankPayload(form, true);
  assert.equal(payload.get("employeeId"), "5");
  assert.equal(payload.get("accountNo"), "001234");
  assert.equal(payload.get("routingNo"), "009876");
  assert.equal(payload.get("crBy"), "9");
  assert.equal(payload.get("status"), "approved");
  assert.equal(payload.get("_method"), "PATCH");
  assert.equal(bankPayload(form).has("_method"), false);
  assert.equal(employeeLabel(row), "Test User · emp-5");
});
