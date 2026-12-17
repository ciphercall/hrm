import test from "node:test";
import assert from "node:assert/strict";
import {
  parseDetails,
  detailKeys,
  pdfColumns,
} from "../src/pages/assessment-result/resultFields.js";
test("malformed or missing details are safe", () => {
  assert.deepEqual(parseDetails("{bad"), []);
  assert.deepEqual(parseDetails(null), []);
  assert.deepEqual(parseDetails("{}"), []);
});
test("columns cover every employee and preserve zero marks", () => {
  const rows = parseDetails(
    '[{"Employee":"A","employeeId":1,"Q1":0},{"Employee":"B","employeeId":2,"Q2":5}]'
  );
  assert.deepEqual(detailKeys(rows), ["Employee", "Q1", "Q2"]);
  assert.equal(rows[0].Q1, 0);
  assert.equal(pdfColumns[0].lines({ id: 0, date: null })[0], "0");
});

import {
  questionConfig,
  updateMark,
  validateMarks,
  resultPayload,
} from "../src/pages/assessment-result/resultFields.js";
test("audience config distinguishes KPI and performance roles", () => {
  assert.deepEqual(questionConfig("performance supervisor"), {
    employeeType: "worker",
    questionType: "For Performance Question",
    questionFor: "performanceForSupervisor",
  });
  assert.equal(questionConfig("invalid"), null);
});
test("mark updates calculate totals without counting employee ids", () => {
  assert.equal(
    updateMark({ employeeId: 99, Q1: 2, Q2: 3, Total: 5 }, "Q1", "0").Total,
    3
  );
  assert.notEqual(validateMarks([{ Q1: -1 }], 10), "");
  assert.notEqual(validateMarks([{ Q1: 11 }], 10), "");
  assert.equal(validateMarks([{ Q1: 0, Q2: 10 }], 10), "");
});
test("create and edit retain the original multipart contract", () => {
  const form = {
    date: "2026-10-08",
    sectorId: 1,
    departmentId: 2,
    assessmentId: 3,
    weeklyOrMonthly: "Monthly",
  };
  const rows = [{ Employee: "A", employeeId: 99, Q1: "0", Q2: "5", Total: 5 }];
  const create = resultPayload(form, rows);
  assert.equal(create.get("weeklyOrMonthly"), "Monthly");
  assert.equal(create.has("_method"), false);
  const edit = resultPayload(form, rows, true);
  assert.equal(edit.get("_method"), "PATCH");
  assert.equal(edit.has("weeklyOrMonthly"), false);
  assert.deepEqual(JSON.parse(edit.get("details")), [
    { Employee: "A", employeeId: 99, Q1: 0, Q2: 5, Total: 5 },
  ]);
});
