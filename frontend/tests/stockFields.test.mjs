import assert from "node:assert/strict";
import {
  requestParams,
  validate,
  totals,
  text,
  dateLabel,
  loadAllStocks,
  pdfColumns,
  stockPagination,
  paginationNumber,
} from "../src/pages/new-leave-stock/stockFields.js";
const filters = {
  employee: "2280",
  year: "7",
  type: "2",
  from: "",
  to: "2026-10-08",
};
assert.deepEqual(requestParams(filters, 2, 100), {
  employeeId: "2280",
  newLeaveYearId: "7",
  newLeaveTypeId: "2",
  startDate: "",
  endDate: "2026-10-08",
  page: 2,
  limit: 100,
});
assert.equal(validate(filters), "");
assert.match(validate({ ...filters, from: "2026-10-09" }), /on or after/);
assert.equal(text(0), "0");
assert.equal(dateLabel(null), "—");
assert.deepEqual(
  totals([
    { earned: "2.5", used: 1, adjusted: -1, balance: 0.5 },
    { earned: 0, used: 0, adjusted: 0, balance: 0 },
  ]),
  { earned: 2.5, used: 1, adjusted: -1, balance: 0.5 }
);
const calls = [];
const rows = await loadAllStocks(
  {
    getAllPaginated: async (params) => {
      calls.push(params);
      return {
        data:
          params.page === 1 ? [{ id: 1 }, { id: 2 }] : [{ id: 2 }, { id: 3 }],
        meta: { total: 3, last_page: 2 },
      };
    },
  },
  filters
);
assert.equal(rows.length, 3);
assert.deepEqual(
  calls.map((params) => params.page),
  [1, 2]
);
assert.ok(calls.every((params) => params.employeeId === "2280"));
await assert.rejects(
  () =>
    loadAllStocks(
      {
        getAllPaginated: async () => ({
          data: [{ id: 1 }],
          meta: { total: 3, last_page: 3 },
        }),
      },
      filters
    ),
  /next stock page/
);
for (const column of pdfColumns)
  assert.ok(Array.isArray(column.lines({ id: 1, balance: 0 })));
console.log(
  "Stock pagination, applied parameters, totals, zero values and all-page printing checks passed."
);

assert.equal(paginationNumber("1,250", 0), 1250);
for (const bad of ["NaN", "undefined", "", null, undefined, {}, -1, Infinity])
  assert.equal(paginationNumber(bad, 12), 12);
assert.deepEqual(
  stockPagination(
    { total: "NaN", current_page: "NaN", per_page: "NaN" },
    [{ id: 1 }, { id: 2 }],
    2,
    50
  ),
  { total: 52, page: 2, limit: 50 }
);
assert.deepEqual(
  stockPagination(
    { total: "1,250", current_page: "2", per_page: "50" },
    [{ id: 1 }],
    2,
    50
  ),
  { total: 1250, page: 2, limit: 50 }
);
assert.deepEqual(stockPagination({}, [], 1, 50), {
  total: 0,
  page: 1,
  limit: 50,
});
