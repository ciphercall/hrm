import test from "node:test";
import assert from "node:assert/strict";
import {
  getColumnTotals,
  sumColumn,
} from "../src/components/ui/data-table-component/columnTotals.js";

test("sums numeric strings, decimals and negatives without including missing or invalid values", () => {
  assert.equal(
    sumColumn(
      [
        { n: "1,200.25" },
        { n: -2 },
        { n: "" },
        {},
        { n: "invalid" },
        { n: Infinity },
      ],
      "n"
    ),
    1198.25
  );
});

test("only explicitly marked columns are totaled, leaving IDs and rates alone", () => {
  const columns = [
    { name: "ID", selector: (r) => r.id },
    { name: "Rate", selector: (r) => r.rate },
    { name: "Amount", selector: (r) => r.amount, total: true },
  ];
  assert.deepEqual(
    getColumnTotals(columns, [
      { id: 9, rate: 2, amount: 15 },
      { id: 8, rate: 3, amount: 5 },
    ]),
    { 2: [{ label: "", value: "20" }] }
  );
});

test("grouped totals retain their labels and support nested values and computed amounts", () => {
  const columns = [
    {
      total: {
        Present: "summary.present",
        Payable: (r) => r.pay + r.adjustment,
      },
    },
  ];
  assert.deepEqual(
    getColumnTotals(columns, [
      { summary: { present: 2 }, pay: 20, adjustment: -3 },
      { summary: { present: 1 }, pay: 5, adjustment: 1 },
    ]),
    {
      0: [
        { label: "Present", value: "3" },
        { label: "Payable", value: "23" },
      ],
    }
  );
});

test("totals follow the supplied visible page and support duration formatting", () => {
  const columns = [
    {
      selector: (r) => r.minutes,
      total: true,
      totalFormat: (n) => `${Math.floor(n / 60)}h ${n % 60}m`,
    },
  ];
  const rows = [{ minutes: 90 }, { minutes: 30 }, { minutes: 60 }];
  assert.equal(getColumnTotals(columns, rows.slice(0, 2))[0][0].value, "2h 0m");
  assert.equal(getColumnTotals(columns, rows.slice(2))[0][0].value, "1h 0m");
  assert.equal(getColumnTotals(columns, [])[0][0].value, "0h 0m");
});
