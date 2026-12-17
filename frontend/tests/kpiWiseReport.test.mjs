import test from "node:test";
import assert from "node:assert/strict";
import {
  monthlyScores,
  billInfo,
  validate,
} from "../src/pages/kpi-assessment-report/reportFields.js";
test("monthly assessment scores combine for eligibility without mixing months", () => {
  const groups = [
    {
      date: "2026-10-01",
      employees: [
        { employeeId: 1, obtainedMark: 90, totalMark: 100, serviceBill: 500 },
      ],
    },
    {
      date: "2026-10-20",
      employees: [{ employeeId: 1, obtainedMark: 70, totalMark: 100 }],
    },
    {
      date: "2026-09-01",
      employees: [{ employeeId: 1, obtainedMark: 0, totalMark: 100 }],
    },
  ];
  const scores = monthlyScores(groups);
  assert.equal(
    billInfo(groups[0], groups[0].employees[0], scores, 80).payable,
    500
  );
  assert.equal(
    billInfo(groups[0], groups[0].employees[0], scores, 81).payable,
    0
  );
  assert.equal(
    billInfo(groups[2], groups[2].employees[0], scores, 80).percentage,
    0
  );
});
test("date and service bill threshold validation", () => {
  assert.notEqual(validate({ serviceBillMinPercentage: 101 }), "");
  assert.notEqual(
    validate({
      startDate: "2026-10-08",
      endDate: "2026-10-01",
      serviceBillMinPercentage: 80,
    }),
    ""
  );
  assert.equal(validate({ serviceBillMinPercentage: 0 }), "");
});
