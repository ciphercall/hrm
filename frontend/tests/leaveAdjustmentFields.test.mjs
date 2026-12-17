import assert from "node:assert/strict";
import {
  fromAdjustment,
  adjustmentPayload,
  validateForm,
  requestParams,
  loadAllAdjustments,
  totalDays,
} from "../src/pages/new-leave-adjustment/adjustmentFields.js";
const form = fromAdjustment({
  employee: { id: 2 },
  newLeaveYear: { id: 3 },
  newLeaveType: { id: 4 },
  adjustmentDays: 0,
  reason: "",
});
assert.equal(form.adjustmentDays, 0);
assert.equal(validateForm(form), "");
assert.equal(validateForm({ ...form, adjustmentDays: -1.5 }), "");
assert.match(validateForm({ ...form, adjustmentDays: "" }), /valid adjustment/);
assert.match(validateForm({ ...form, employeeId: "" }), /Choose/);
const payload = adjustmentPayload(form, true);
assert.equal(payload.get("_method"), "PATCH");
assert.equal(payload.get("adjustmentDays"), "0");
assert.equal(payload.has("status"), false);
assert.equal(payload.has("crBy"), false);
const filters = {
  employee: "2",
  year: "3",
  type: "4",
  status: "approved",
  from: "2026-10-01",
  to: "2026-10-08",
};
assert.deepEqual(requestParams(filters, 2, 50), {
  employeeId: "2",
  newLeaveYearId: "3",
  newLeaveTypeId: "4",
  status: "approved",
  fromDate: "2026-10-01",
  toDate: "2026-10-08",
  page: 2,
  limit: 50,
});
const calls = [];
await loadAllAdjustments(
  {
    getAllPaginated: async (params) => {
      calls.push(params);
      return { data: [{ id: params.page }], meta: { total: 2, last_page: 2 } };
    },
  },
  filters
);
assert.equal(calls.length, 2);
assert.ok(
  calls.every(
    (params) =>
      params.status === "approved" &&
      params.fromDate === "2026-10-01" &&
      !("startDate" in params)
  )
);
assert.equal(totalDays([{ adjustmentDays: -1.5 }, { adjustmentDays: 2 }]), 0.5);
console.log(
  "Adjustment multipart, signed days, zero values and print filter checks passed."
);
