import assert from "node:assert/strict";
import {
  text,
  totalDays,
  detailFields,
  pdfColumns,
  csvRows,
  stockPagination,
  loadAllLedgers,
} from "../src/pages/new-leave-ledger/ledgerFields.js";
const row = {
  id: 1,
  employee: { id: 2, emp_id: "emp-002", first_name: "Test" },
  days: -1.5,
  refId: 0,
  trxDate: "2026-10-08",
  trxType: "adjustment",
  note: "Long note",
};
assert.equal(text(0), "0");
assert.equal(totalDays([row, { days: "2.5" }]), 1);
assert.equal(
  detailFields.find((field) => field.key === "refId").value(row),
  "0"
);
assert.equal(csvRows([row])[0]["Reference ID"], 0);
for (const column of pdfColumns) assert.ok(Array.isArray(column.lines(row)));
assert.deepEqual(stockPagination({ total: "NaN" }, [row], 1, 50), {
  total: 1,
  page: 1,
  limit: 50,
});
const calls = [];
const result = await loadAllLedgers(
  {
    getAllPaginated: async (params) => {
      calls.push(params);
      return {
        data: [{ ...row, id: params.page }],
        meta: { total: 2, last_page: 2 },
      };
    },
  },
  { employee: "2", year: "3", type: "4", from: "2026-10-01", to: "2026-10-08" }
);
assert.equal(result.length, 2);
assert.ok(calls.every((params) => params.employeeId === "2"));
assert.deepEqual(
  calls.map((params) => params.page),
  [1, 2]
);
console.log(
  "Ledger signed days, references, PDF columns, pagination and all-page filters passed."
);
