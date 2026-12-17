import test from "node:test";
import assert from "node:assert/strict";
import {
  fromTermination,
  terminationPayload,
  validateTermination,
  attachmentUrl,
} from "../src/pages/termination/terminationFields.js";
test("termination edit preserves sector snapshot, clearance and approval", () => {
  const form = fromTermination({
    employee: { id: 1 },
    sector: { id: 7 },
    terminationType: "Employment Termination",
    noticeDate: "2026-10-01T00:00:00",
    terminationDate: "2026-10-08",
    pfStatus: "Paid",
    salaryStatus: "Due",
    attendanceStatus: "Closed",
    messStatus: "Clear",
    serviceStatus: "Clear",
    crBy: { id: 9 },
    appBy: { id: 10 },
    status: "approved",
  });
  assert.equal(form.sectorId, "7");
  assert.equal(validateTermination(form), "");
  assert.ok(validateTermination({ ...form, terminationDate: "2026-09-30" }));
  const p = terminationPayload(form, true);
  assert.equal(p.get("sectorId"), "7");
  assert.equal(p.get("pfStatus"), "Paid");
  assert.equal(p.get("crBy"), "9");
  assert.equal(p.get("appBy"), "10");
  assert.equal(p.get("_method"), "PATCH");
  assert.equal(p.has("attachment"), false);
  const file = new Blob(["test"], { type: "application/pdf" });
  const attached = terminationPayload(form, false, file);
  assert.equal(attached.getAll("attachment").length, 1);
  assert.equal(attached.has("_method"), false);
});
test("termination attachment link permits normal URLs", () => {
  assert.equal(
    attachmentUrl({ attachment: "https://example.com/file.pdf" }),
    "https://example.com/file.pdf"
  );
  assert.equal(attachmentUrl({ attachment: "/files/a.pdf" }), "/files/a.pdf");
  assert.equal(attachmentUrl({ attachment: "javascript:alert(1)" }), "");
});
