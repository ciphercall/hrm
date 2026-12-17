import assert from "node:assert/strict";
import {
  buildApiParams,
  defaults,
  allowedDecisions,
  requestedTime,
  detailFields,
  pdfColumns,
} from "../src/pages/attendance-ops/attendanceRequestFields.js";
assert.deepEqual(buildApiParams(defaults()), { limit: 100 });
assert.deepEqual(
  buildApiParams({
    ...defaults(),
    employeeId: "00123",
    status: "supervisor_approved",
    from: "2026-10-01",
  }),
  {
    limit: 100,
    employeeId: "00123",
    status: "supervisor_approved",
    from: "2026-10-01",
  }
);
assert.equal(
  requestedTime({ requestedInTime: "2026-10-01 09:05:00" }),
  "09:05 / no out time yet"
);
assert.equal(requestedTime({ requestedOutTime: "17:00" }), "— / 17:00");
assert.equal(requestedTime({}), "—");
assert.equal(allowedDecisions({}).length, 0);
assert.deepEqual(
  allowedDecisions({ canSupervisorAct: true }).map((item) => [
    item.role,
    item.decision,
  ]),
  [
    ["supervisor", "approved"],
    ["supervisor", "rejected"],
  ]
);
assert.deepEqual(
  allowedDecisions({ canHrReject: true, canHrApprove: false }).map((item) => [
    item.role,
    item.decision,
  ]),
  [["hr", "rejected"]]
);
assert.equal(
  detailFields
    .find((item) => item.key === "deviceApproval")
    .value({ deviceApproval: { message: "Unregistered device" } }),
  "Unregistered device"
);
for (const column of pdfColumns)
  assert.ok(
    Array.isArray(column.lines({ employee: { id: "0001" }, status: "pending" }))
  );
