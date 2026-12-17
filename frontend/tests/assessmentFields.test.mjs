import assert from "node:assert/strict";
import {
  empty,
  validate,
  payload,
  questionFor,
  queryParams,
  pdfColumns,
} from "../src/pages/kpi-assessment/assessmentFields.js";
const f = {
  ...empty(),
  name: "October KPI",
  sectorId: 1,
  departmentId: 2,
  assessmentFor: "performance officer",
  weeklyOrMonthly: "Monthly",
  month: "2",
  year: "2026",
  totalMark: 0,
};
assert.equal(validate(f), "");
assert.equal(questionFor(f.assessmentFor), "performanceForOfficer");
assert.equal(payload(f, true).get("_method"), "PATCH");
assert.equal(payload(f).get("month"), "2026-02");
assert.equal(payload(f).get("totalMark"), "0");
assert.equal(queryParams({ ...f, status: "pending" }).month, "2026-02");
assert.ok(validate({ ...f, totalMark: "NaN" }));
assert.ok(validate({ ...f, month: 13 }));
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(f)));
console.log(
  "Assessment audience mapping, period padding, zero marks, validation, PATCH payload and PDF fields passed."
);
