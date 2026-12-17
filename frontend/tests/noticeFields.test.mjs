import test from "node:test";
import assert from "node:assert/strict";
import {
  fromNotice,
  noticePayload,
  pdfColumns,
} from "../src/pages/notice/noticeFields.js";
test("notice edit preserves department creator status and existing image", () => {
  const form = fromNotice({
    nTitle: "Title",
    nType: "Policy Notices",
    department: { id: 2 },
    postDate: "2026-10-01T00:00:00",
    endDate: "2026-10-03",
    content: "Long content",
    crBy: "Admin",
    status: "approved",
    image: "existing.png",
  });
  const payload = noticePayload(form, true);
  assert.equal(payload.get("departmentId"), "2");
  assert.equal(payload.get("postDate"), "2026-10-01");
  assert.equal(payload.get("crBy"), "Admin");
  assert.equal(payload.get("status"), "approved");
  assert.equal(payload.get("_method"), "PATCH");
  assert.equal(payload.has("image"), false);
});
test("new notice image is uploaded once without PATCH on create", () => {
  const image = new Blob(["image"], { type: "image/png" });
  const payload = noticePayload(fromNotice({ nTitle: "New" }), false, image);
  assert.equal(payload.getAll("image").length, 1);
  assert.equal(payload.get("image").type, "image/png");
  assert.equal(payload.has("_method"), false);
});
test("notice print includes identifier department schedule and creator", () => {
  const row = {
    nTitle: "Title",
    noticeId: "not-001",
    department: { name: "Sales" },
    postDate: "2026-10-01",
    endDate: "2026-10-03",
    crBy: "Admin",
    status: "approved",
  };
  const lines = pdfColumns.flatMap((column) => column.lines(row));
  assert.ok(lines.includes("not-001"));
  assert.ok(lines.includes("Sales"));
  assert.ok(lines.includes("Admin"));
});
