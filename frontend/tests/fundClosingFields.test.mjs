import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeMonth,
  closingError,
  closingPayload,
  closingMonthCount,
} from "../src/pages/provident-fund/fundClosingFields.js";
test("closing month ranges normalize and count both endpoints across years", () => {
  assert.equal(normalizeMonth("2025-1"), "2025-01");
  assert.equal(normalizeMonth("2025-12-01"), "2025-12");
  assert.equal(normalizeMonth("2025-13"), "");
  assert.equal(closingMonthCount("2025-11", "2026-02"), 4);
  assert.equal(closingMonthCount("2026-01", "2025-12"), 0);
});
test("close rejects reversed months invalid rates and preserves decimal payload", () => {
  assert.match(
    closingError({
      fromMonth: "2025-12",
      toMonth: "2025-01",
      interestRate: "8",
    }),
    /on or after/
  );
  assert.match(
    closingError({
      fromMonth: "2025-01",
      toMonth: "2025-12",
      interestRate: "-1",
    }),
    /non-negative/
  );
  const form = {
    fromMonth: "2025-01",
    toMonth: "2025-12",
    interestRate: "8.75",
  };
  assert.equal(closingError(form), "");
  assert.deepEqual(closingPayload(form), form);
});
