import assert from "node:assert/strict";
import {
  filterRows,
  amountTotal,
  groupKey,
  groupLink,
  pdfColumns,
  csvRows,
} from "../src/pages/bonus/bonusReportFields.js";
const row = {
  sectorId: 7,
  sectorName: "Head Office",
  bonus_date: "2026-10-08",
  bonus_category: "yearly",
  bonus_type: "flat",
  status: "Approved",
  amount: 0,
  total_amount: "125.50",
  employee: { id: 1, emp_id: "emp-001", first_name: "Test" },
};
assert.equal(
  filterRows([row], {
    employee: "1",
    sector: "7",
    category: "yearly",
    type: "flat",
    status: "approved",
    from: "2026-10-01",
    to: "2026-10-08",
  }).length,
  1
);
assert.equal(amountTotal([row, { amount: "bad" }]), 0);
assert.equal(amountTotal([row], true), 125.5);
assert.notEqual(groupKey(row), groupKey({ ...row, sectorId: 8 }));
assert.match(groupLink(row), /sectorId=7/);
assert.equal(csvRows([row])[0].Amount, 0);
for (const summary of [true, false])
  for (const column of pdfColumns(summary))
    assert.ok(Array.isArray(column.lines(row)));
console.log(
  "Bonus group identity, filters, totals, zero amounts and PDF columns passed."
);
