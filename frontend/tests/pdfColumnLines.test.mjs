import test from "node:test";
import assert from "node:assert/strict";
import { pdfColumnLines } from "../src/components/ui/pdfColumnLines.js";

test("PDF supports multi-line columns and scalar value columns", () => {
  const row = { amount: 0, name: "Employee" };
  assert.deepEqual(pdfColumnLines({ lines: (r) => [r.name, r.amount] }, row), [
    "Employee",
    0,
  ]);
  assert.deepEqual(pdfColumnLines({ value: (r) => r.amount }, row), [0]);
  assert.deepEqual(pdfColumnLines({ value: (r) => r.name }, row), ["Employee"]);
  assert.deepEqual(pdfColumnLines({ lines: () => "Single line" }, row), [
    "Single line",
  ]);
  assert.deepEqual(pdfColumnLines({ selector: (r) => r.name }, row), [
    "Employee",
  ]);
  assert.deepEqual(pdfColumnLines({ key: "amount" }, row), [0]);
  assert.deepEqual(pdfColumnLines({ key: "missing" }, row), ["—"]);
});
