import test from "node:test";
import assert from "node:assert/strict";
import {
  fromPunishment,
  punishmentPayload,
  validateAmount,
  monetaryTotal,
} from "../src/pages/punishment/punishmentFields.js";
test("punishment edit preserves zero, approval ids, date and PATCH", () => {
  const form = fromPunishment({
    employee: { id: 5 },
    date: "2026-10-08T00:00:00",
    punishmentType: "Money",
    punishmentAmount: 0,
    offense: "Test",
    crBy: { id: 9 },
    appBy: { id: 10 },
    status: "approved",
  });
  const p = punishmentPayload(form, true);
  assert.equal(p.get("punishmentAmount"), "0");
  assert.equal(p.get("employeeId"), "5");
  assert.equal(p.get("crBy"), "9");
  assert.equal(p.get("appBy"), "10");
  assert.equal(p.get("date"), "2026-10-08");
  assert.equal(p.get("_method"), "PATCH");
  assert.equal(validateAmount(form), "");
  assert.ok(validateAmount({ ...form, punishmentAmount: -1 }));
  assert.ok(validateAmount({ ...form, punishmentAmount: "" }));
  assert.equal(
    validateAmount({ ...form, punishmentType: "Others", punishmentAmount: "" }),
    ""
  );
  assert.equal(punishmentPayload(form).has("_method"), false);
});
test("monetary total excludes other punishments and handles decimals", () => {
  assert.equal(
    monetaryTotal([
      { punishmentType: "Money", punishmentAmount: "100.25" },
      { punishmentType: "Others", punishmentAmount: 200 },
      { punishmentType: "Money", punishmentAmount: 0 },
    ]),
    100.25
  );
});
