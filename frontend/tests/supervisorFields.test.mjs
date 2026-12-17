import assert from "node:assert/strict";
import {
  assignmentPayload,
  validateAssignment,
  filterAssignments,
  defaults,
  pdfColumns,
} from "../src/pages/attendance-ops/supervisorFields.js";
const options = {
  data: [1, 2, 3].map((employeeId) => ({
    employeeId,
    name: "Employee " + employeeId,
    emp_id: "emp-" + employeeId,
  })),
  meta: { assignedSubordinateEmployeeIds: [3] },
};
const form = {
  sectorId: "7",
  leaderEmployeeId: "1",
  subordinateEmployeeIds: ["2"],
  note: "Reporting line",
};
assert.equal(validateAssignment(form, options), "");
assert.match(
  validateAssignment({ ...form, subordinateEmployeeIds: ["1"] }, options),
  /cannot also/
);
assert.match(
  validateAssignment({ ...form, subordinateEmployeeIds: ["3"] }, options),
  /already assigned/
);
assert.match(
  validateAssignment({ ...form, subordinateEmployeeIds: ["4"] }, options),
  /selected sector/
);
assert.match(
  validateAssignment({ ...form, sectorId: "bad" }, options),
  /Invalid/
);
assert.deepEqual(
  assignmentPayload({ ...form, subordinateEmployeeIds: ["2", "2"] }),
  {
    sectorId: 7,
    leaderEmployeeId: 1,
    subordinateEmployeeIds: [2],
    note: "Reporting line",
  }
);
const rows = [
  {
    id: 1,
    leader: { name: "Leader" },
    subordinate: { name: "Jane", emp_id: "emp-001" },
    effectiveFrom: "2026-10-01",
    status: "active",
  },
  {
    id: 2,
    subordinate: { name: "John" },
    effectiveFrom: "2026-09-01",
    status: "inactive",
  },
];
assert.equal(
  filterAssignments(rows, { ...defaults(), search: "EMP-001" })[0].id,
  1
);
assert.equal(
  filterAssignments(rows, { ...defaults(), status: "inactive" })[0].id,
  2
);
assert.equal(
  filterAssignments(rows, {
    ...defaults(),
    from: "2026-10-01",
    to: "2026-10-08",
  }).length,
  1
);
for (const column of pdfColumns)
  assert.ok(column.lines?.(rows[0]) || column.value?.(rows[0]));
