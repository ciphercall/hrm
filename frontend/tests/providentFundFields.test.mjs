import test from "node:test";
import assert from "node:assert/strict";
import {
  fromFund,
  fundPayload,
  withdrawalAmounts,
  withdrawalPayload,
  personName,
  monthLabel,
} from "../src/pages/provident-fund/providentFundFields.js";
test("withdrawal matches existing principal and interest profit formula", () => {
  const info = {
    openingBalance: 10000,
    openingBalanceInterest: 100,
    pfAmountTotal: 2000,
    pfInterestTotal: 50,
  };
  const amounts = withdrawalAmounts(info, 10);
  assert.deepEqual(amounts, {
    main: 12000,
    interest: 150,
    balance: 12150,
    profit: 1200,
    total: 13350,
  });
  const payload = withdrawalPayload("2", "2026-10-03", amounts);
  assert.equal(payload.get("month"), "2026-10");
  assert.equal(payload.get("closingBalanceWithProfit"), "13350");
  assert.equal(payload.has("_method"), false);
});
test("fund edit preserves dates zero values employee creator and status", () => {
  const form = fromFund({
    employee: { id: 2 },
    basicSalary: 0,
    grossSalary: 20000,
    percentPf: 0,
    crBy: { id: 9, name: "Admin" },
    status: "approved",
    addDate: "2026-10-01T00:00:00",
  });
  const payload = fundPayload(form);
  assert.equal(payload.get("employeeId"), "2");
  assert.equal(payload.get("basicSalary"), "0");
  assert.equal(payload.get("percentPf"), "0");
  assert.equal(payload.get("crBy"), "9");
  assert.equal(payload.get("status"), "approved");
  assert.equal(payload.get("addDate"), "2026-10-01");
  assert.equal(payload.getAll("_method").length, 1);
});
test("missing balances are zero and dates creators render safely", () => {
  assert.equal(withdrawalAmounts(null, 0).total, 0);
  assert.equal(personName({ name: "Admin" }), "Admin");
  assert.equal(monthLabel(null), "—");
});
