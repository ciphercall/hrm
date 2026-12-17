import test from "node:test";
import assert from "node:assert/strict";
import {
  paidLeave,
  availableLeave,
  incrementSalary,
  leaveAmount,
  normalizeReport,
  pdfColumns,
  detailFields,
  requestParams,
  defaults,
} from "../src/pages/attendance/totalSummaryFields.js";
test("summary preserves paid, expended, absent deduction and salary calculations", () => {
  const row = {
    totalPaidLeaves: 3,
    totalLeaveTableinfo: { totalQty: 5 },
    totalEarnedLeave: 12,
    absentDeductionLeave: 2,
    beforeIncSalary: 9000,
    afterIncSalary: 12000,
  };
  assert.equal(paidLeave(row), 5);
  assert.equal(availableLeave(row), 5);
  assert.equal(incrementSalary(row, "before"), 9000);
  assert.equal(leaveAmount(row, "after"), 2000);
  assert.equal(availableLeave({ ...row, totalEarnedLeave: 2 }), 0);
  assert.equal(
    detailFields()
      .find((field) => field.key === "expended")
      .value(row),
    "5"
  );
});
test("object-keyed API summaries retain total employees and pagination", () => {
  const report = normalizeReport({
    data: { 8: { employeeId: 8, employeeName: "Employee" } },
    meta: { total_employees: 200, returned: 1 },
  });
  assert.equal(report.rows[0].id, 8);
  assert.equal(report.total, 200);
  const params = requestParams(
    {
      ...defaults(),
      unpaid: "0",
      deduction: "3",
      search: "  Test  ",
      sector: "2",
    },
    2,
    50
  );
  assert.equal(params.page, 2);
  assert.equal(params.limit, 50);
  assert.equal(params.count_unpaid_in_spent, 0);
  assert.equal(params.absent_deduction, 3);
  assert.equal(params.search, "Test");
});
test("salary columns and fields are absent unless explicitly enabled", () => {
  assert.ok(!pdfColumns().some((column) => column.key === "salary"));
  assert.ok(!detailFields().some((field) => field.key === "salary"));
  assert.ok(pdfColumns("after").some((column) => column.key === "salary"));
  for (const type of ["", "before", "after"])
    assert.ok(
      Math.abs(
        pdfColumns(type).reduce(
          (sum, column) => sum + parseFloat(column.width),
          0
        ) - 100
      ) < 0.001
    );
});
