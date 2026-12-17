import test from "node:test";
import assert from "node:assert/strict";
import {
  employeeName,
  snapshotFields,
  ledgerTotals,
  person,
} from "../src/pages/facility-ledgers/ledgerFields.js";
test("ledger preserves historical snapshot and handles missing snapshots", () => {
  const row = {
    employeeNameID: "Test Employee (emp-1)",
    facilityDetails: {
      designationName: "Old role",
      departmentName: "Old department",
      sGross: 0,
      loanF: false,
      others: 5,
      othersPayable: 7,
    },
  };
  assert.equal(employeeName(row), "Test Employee (emp-1)");
  assert.equal(
    snapshotFields.find((f) => f.key === "designationName").value(row),
    "Old role"
  );
  assert.equal(
    snapshotFields.find((f) => f.key === "departmentName").value(row),
    "Old department"
  );
  assert.equal(snapshotFields.find((f) => f.key === "sGross").value(row), "0");
  assert.equal(snapshotFields.find((f) => f.key === "loanF").value(row), "No");
  assert.equal(
    snapshotFields.find((f) => f.key === "othersPayable").value(row),
    "7"
  );
  for (const field of snapshotFields) assert.equal(field.value({}), "—");
});
test("ledger activity totals and employee fallbacks", () => {
  assert.deepEqual(
    ledgerTotals([
      { transferId: "tr-1" },
      { incrementId: "in-1" },
      { transferId: "tr-2", incrementId: "in-2" },
    ]),
    { transfers: 2, increments: 2 }
  );
  assert.equal(
    employeeName({
      employee: { first_name: "Test", last_name: "User", emp_id: "emp-1" },
    }),
    "Test User · emp-1"
  );
  assert.equal(person({ name: "Admin" }), "Admin");
});
