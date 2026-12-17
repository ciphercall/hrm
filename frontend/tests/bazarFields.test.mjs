import assert from "node:assert/strict";
import {
  lineTotal,
  subtotal,
  total,
  validate,
  payload,
  normalizeReport,
  blankItem,
  monthlyApprovedTotal,
} from "../src/pages/bazar/bazarFields.js";
const form = {
  sectorId: 2,
  bDate: "2026-10-08",
  discount: 5,
  othersAmount: 2,
  note: "",
  status: "approved",
};
const rows = [
  {
    id: 4,
    _key: 99,
    itemId: 3,
    bQty: "1.5",
    unit: "Kg",
    unitPrice: "20.25",
    note: "",
  },
  { itemId: 9, bQty: 2, unit: "Piece", unitPrice: 0 },
  blankItem(),
];
assert.equal(lineTotal(rows[0]), 30.38);
assert.equal(subtotal(rows), 30.38);
assert.equal(total(form, rows), 27.38);
assert.equal(validate(form, rows), "");
const edit = payload(form, rows, true);
assert.equal(edit._method, "PUT");
assert.equal(edit.status, "approved");
assert.equal(edit.bazarDetails.length, 2);
assert.equal(edit.bazarDetails[0].id, 4);
assert.ok(!("_key" in edit.bazarDetails[0]));
assert.equal(edit.bazarDetails[1].unitPrice, 0);
assert.ok(validate({ ...form, discount: 100 }, rows));
assert.ok(validate(form, [{ ...rows[0], bQty: -1 }]));
assert.ok(validate(form, [{ ...rows[0], unitPrice: -1 }]));
assert.ok(validate(form, [blankItem()]));
assert.equal(
  normalizeReport({ data: rows, totalCount: "65" }, 1, 30).total,
  65
);
assert.equal(normalizeReport({ data: [], totalCount: "NaN" }).server, false);
assert.equal(
  normalizeReport({ data: rows, meta: { total: "65", per_page: 30 } }, 2, 50)
    .perPage,
  30
);
console.log(
  "Bazar totals, validation, update payload and pagination checks passed."
);

assert.equal(
  monthlyApprovedTotal(
    [
      { sectorId: 2, bDate: "2026-10-08", status: "approved", totalAmount: 10 },
      { sectorId: 2, bDate: "2025-10-08", status: "approved", totalAmount: 90 },
      { sectorId: 3, bDate: "2026-10-08", status: "approved", totalAmount: 30 },
      { sectorId: 2, bDate: "2026-10-09", status: "declined", totalAmount: 50 },
    ],
    { sectorId: 2, bDate: "2026-10-08" }
  ),
  10
);
