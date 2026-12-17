import test from "node:test";
import assert from "node:assert/strict";
import {
  salaryBreakdown,
  enabled,
} from "../src/pages/employee-facility/facilityFields.js";

test("salary allocation respects medical bands and designation-based food allowance", () => {
  for (const [gross, medicals] of [
    [10500, 300],
    [10501, 500],
    [15000, 500],
    [15001, 600],
    [20000, 600],
    [20001, 800],
    [25000, 800],
    [25001, 1000],
  ]) {
    assert.equal(salaryBreakdown(gross, "officer").medicals, medicals);
    assert.equal(salaryBreakdown(gross, "worker").foods, 700);
    assert.equal(salaryBreakdown(gross, "supervisor").foods, 700);
    assert.equal(salaryBreakdown(gross, "officer").foods, 0);
  }
  assert.deepEqual(salaryBreakdown(15000, "worker"), {
    basics: 9200,
    houses: 4600,
    medicals: 500,
    foods: 700,
  });
});

test("rounding keeps total allocation equal to gross, including fractional amounts", () => {
  for (const type of ["worker", "supervisor", "officer", ""]) {
    for (const gross of [10000, 10001, 14001, 15000, 18000.5, 22000, 30000]) {
      const parts = salaryBreakdown(gross, type);
      assert.equal(
        Object.values(parts).reduce((sum, value) => sum + value, 0),
        gross
      );
      assert.ok(Object.values(parts).every((value) => value >= 0));
    }
  }
  assert.deepEqual(salaryBreakdown(0), {
    basics: 0,
    houses: 0,
    medicals: 0,
    foods: 0,
  });
  assert.equal(salaryBreakdown(500, "worker"), null);
  assert.equal(salaryBreakdown(-10), null);
  assert.equal(salaryBreakdown("invalid"), null);
});

test("benefit flags recognize Yes/No, numeric and boolean API values", () => {
  for (const value of ["Yes", "yes", 1, "1", true, "true"])
    assert.equal(enabled(value), true);
  for (const value of ["No", "no", 0, "0", false, null, undefined, "false"])
    assert.equal(enabled(value), false);
});
