import assert from "node:assert/strict";
import {
  empty,
  changeType,
  validate,
  payload,
  audienceLabels,
  pdfColumns,
} from "../src/pages/kpi-questions/questionFields.js";
const f = {
  ...empty(),
  question: "Test?",
  department: 2,
  kpiOrPerformanceQue: "For KPI Question",
  perQueMark: 0,
  forWorker: true,
  forOfficer: true,
};
assert.equal(validate(f), "");
assert.deepEqual(audienceLabels(f), ["For Worker", "For Officer"]);
const changed = changeType(f, "For Performance Question");
assert.equal(changed.forWorker, false);
assert.equal(changed.forOfficer, false);
assert.ok(validate({ ...f, question: " " }));
assert.ok(validate({ ...f, perQueMark: "NaN" }));
assert.equal(payload(f).get("perQueMark"), "0");
assert.equal(payload(f).get("forWorker"), "1");
assert.equal(payload(f).get("performanceForWorker"), "0");
assert.equal(payload(f).has("_method"), false);
for (const c of pdfColumns) assert.ok(Array.isArray(c.lines(f)));
console.log(
  "Multiple audiences, type reset, zero marks, validation and original multipart payload passed."
);
