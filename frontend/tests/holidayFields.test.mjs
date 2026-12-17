import test from "node:test";
import assert from "node:assert/strict";
import {
  duration,
  fromHoliday,
  holidayPayload,
  filterRows,
  filterDefaults,
} from "../src/pages/holiday/holidayFields.js";
test("holiday duration includes both boundary dates and rejects reversed ranges", () => {
  assert.equal(duration({ startDate: "2026-10-01", endDate: "2026-10-03" }), 3);
  assert.equal(duration({ startDate: "2026-10-01", endDate: "2026-10-01" }), 1);
  assert.equal(duration({ startDate: "2026-10-03", endDate: "2026-10-01" }), 0);
});
test("holiday edit keeps scope, status, description and PATCH exactly once", () => {
  const form = fromHoliday({
    holidayName: "Test",
    department: { id: 2 },
    holidayType: "Other",
    status: "approved",
    startDate: "2026-10-01T00:00:00",
    endDate: "2026-10-03",
    description: "Notes",
  });
  const payload = holidayPayload(form, true);
  assert.equal(payload.get("depHoliday"), "2");
  assert.equal(payload.get("status"), "approved");
  assert.equal(payload.get("_method"), "PATCH");
  assert.equal(payload.getAll("holidayName").length, 1);
  assert.equal(payload.get("startDate"), "2026-10-01");
  assert.equal(holidayPayload(form).has("_method"), false);
});
test("holiday filters select overlapping date ranges and department", () => {
  const rows = [
    {
      holidayName: "Test Holiday",
      holidayType: "Other",
      department: { id: 2 },
      status: "Approved",
      startDate: "2026-10-01",
      endDate: "2026-10-03",
    },
    {
      holidayName: "Another",
      department: { id: 1 },
      startDate: "2026-10-10",
      endDate: "2026-10-11",
    },
  ];
  assert.equal(
    filterRows(rows, {
      ...filterDefaults(),
      name: "test",
      department: "2",
      status: "approved",
      start: "2026-10-02",
      end: "2026-10-02",
    }).length,
    1
  );
});
