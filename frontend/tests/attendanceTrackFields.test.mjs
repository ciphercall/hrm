import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeRows,
  hasLeave,
  updatePayload,
  changed,
  totals,
} from "../src/pages/attendance/attendanceTrackFields.js";
test("tracking only updates changed rows for the loaded employee", () => {
  const rows = normalizeRows([
    { attendanceId: 10, attType: "present", hasLeave: false },
    { attendanceId: 11, attType: "Absent", hasLeave: 1 },
  ]);
  rows[1].newVal = "Leave";
  assert.equal(changed(rows[0]), false);
  assert.deepEqual(updatePayload("8", rows), {
    employeeId: "8",
    payload: [{ attendanceId: 11, attendanceType: "Leave" }],
  });
});
test("leave flags are explicit and updates reject unavailable leave or missing IDs", () => {
  assert.equal(hasLeave({ hasLeave: "0" }), false);
  assert.equal(hasLeave({ hasLeave: "false" }), false);
  assert.equal(hasLeave({ hasLeave: "1" }), true);
  assert.throws(
    () =>
      updatePayload("8", [
        {
          attendanceId: 10,
          attType: "Present",
          newVal: "Leave",
          hasLeave: "0",
        },
      ]),
    /Leave must exist/
  );
  assert.throws(
    () => updatePayload("8", [{ attType: "Present", newVal: "Absent" }]),
    /no editable/
  );
  assert.throws(
    () =>
      updatePayload(
        "8",
        normalizeRows([{ attendanceId: 10, attType: "Present" }])
      ),
    /different attendance/
  );
});
test("NULL is sent explicitly and empty current attendance counts as invalid", () => {
  const rows = normalizeRows([
    { attendanceId: 10, attType: "Present" },
    { attendanceId: 11, attType: null },
  ]);
  rows[0].newVal = "NULL";
  assert.equal(updatePayload("8", rows).payload[0].attendanceType, "NULL");
  assert.equal(totals(rows).invalid, 1);
  assert.equal(changed(rows[1]), false);
});
