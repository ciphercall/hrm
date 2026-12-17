import assert from "node:assert/strict";
import dayjs from "dayjs";
import {
  duration,
  yearlyDays,
  fromLeave,
  leavePayload,
  documentUrl,
} from "../src/pages/leave/leaveFields.js";
assert.equal(duration({ startDate: "2026-10-08", endDate: "2026-10-08" }), 1);
assert.equal(duration({ startDate: "2026-10-08", endDate: "2026-10-07" }), 0);
assert.deepEqual(
  yearlyDays(
    [
      { status: "approved", startDate: "2025-12-30", endDate: "2026-01-03" },
      { status: "declined", startDate: "2026-01-01", endDate: "2026-01-03" },
    ],
    dayjs("2026-01-02")
  ),
  { 2025: 2, 2026: 2 }
);
const form = fromLeave({
  employee: { id: 12 },
  leaveType: { id: 3 },
  startDate: "2026-10-01",
  endDate: "2026-10-03",
  reason: "Rest",
  document: "old.pdf",
  status: "pending",
});
const payload = leavePayload(form, true);
assert.equal(payload.get("_method"), "PATCH");
assert.equal(payload.get("employeeId"), "12");
assert.equal(payload.has("document"), false);
assert.equal(payload.has("override"), false);
assert.equal(leavePayload({ ...form, override: true }).get("override"), "1");
assert.equal(documentUrl({ document: "javascript:alert(1)" }), null);
assert.equal(documentUrl({ document: "//external/file" }), null);
assert.equal(
  documentUrl({ document: "/storage/file.pdf" }),
  "/storage/file.pdf"
);
console.log(
  "Leave dates, annual counts, multipart preservation and document URL checks passed."
);
