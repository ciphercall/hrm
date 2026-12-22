import assert from "node:assert/strict";
import { test } from "node:test";
import {
  eventSuffix,
  isNumericId,
  localize,
  normalizeInboxItem,
  pickText,
  safePath,
  validNotificationId,
  validRecordId,
} from "../../src/pcns/normalize.js";

// Hub payloads carry { en, bn }; the UI prefers English and falls back to Bangla.
test("renders English first and falls back to Bangla", () => {
  const row = normalizeInboxItem({
    id: 9,
    event_key: "hrm.leave.submitted",
    route_key: "hrm.leave.view",
    record_id: 4,
    title: { en: "Leave request submitted", bn: "ছুটির আবেদন জমা হয়েছে" },
    body: { en: "Review #4", bn: "পর্যালোচনা #4" },
    priority: "high",
  });

  assert.equal(row.id, "9");
  assert.equal(row.recordId, "4");
  assert.equal(row.routeKey, "hrm.leave.view");
  assert.equal(row.title.en, "Leave request submitted");
  assert.equal(row.body.en, "Review #4");
  assert.equal(row.unread, true);
  assert.equal(pickText(row.title, "en"), "Leave request submitted");
  assert.equal(pickText(row.title, "bn"), "ছুটির আবেদন জমা হয়েছে");
});

test("falls back to the other locale when one side is missing", () => {
  assert.deepEqual(localize({ bn: "শুধু বাংলা" }), { en: "শুধু বাংলা", bn: "শুধু বাংলা" });
  assert.deepEqual(localize({ en: "Only English" }), { en: "Only English", bn: "Only English" });
  assert.deepEqual(localize("Plain"), { en: "Plain", bn: "Plain" });
  assert.equal(pickText({ en: "", bn: "বাংলা" }, "en"), "বাংলা");
  assert.equal(pickText({ en: "English", bn: "" }, "en"), "English");
  assert.equal(pickText(undefined, "en"), "");
});

test("validates ids before they reach the proxy URL", () => {
  assert.equal(validRecordId(4), "4");
  assert.equal(validRecordId("abc_1-2"), "abc_1-2");
  assert.equal(validRecordId("../4"), null);
  assert.equal(validRecordId("4/read"), null);
  assert.equal(validRecordId(""), null);
  assert.equal(validNotificationId("12"), "12");
  assert.equal(validNotificationId("1?user_id=2"), null);
  assert.equal(normalizeInboxItem({ id: 1, route_key: "x", record_id: "../4" }).recordId, null);
});

test("only relative same-origin paths are navigable", () => {
  assert.equal(safePath("/leave-details/12"), "/leave-details/12");
  assert.equal(safePath("/payroll-details/3"), "/payroll-details/3");
  assert.equal(safePath("//evil.example/leave-details/1"), null);
  assert.equal(safePath("https://evil.example/leave-details/1"), null);
  assert.equal(safePath("/leave-details/../../admin"), null);
  assert.equal(safePath("javascript:alert(1)"), null);
  assert.equal(safePath(null), null);
  assert.equal(safePath(12), null);
});

test("normalizes a plain-text row and an unread flag", () => {
  const row = normalizeInboxItem({ id: 1, title: "Plain", read_at: "2026-01-01T00:00:00Z" });
  assert.deepEqual(row.title, { en: "Plain", bn: "Plain" });
  assert.equal(row.unread, false);
  assert.equal(row.priority, "normal");
  assert.equal(row.event, null);
  assert.equal(row.routeKey, null);
});

// The icon map is keyed by the event without the instance app prefix, so both
// office (hrm) and generalized (hrm_demo) events resolve to the same icon.
test("strips the instance app prefix from event keys", () => {
  assert.equal(eventSuffix("hrm.leave.submitted"), "leave.submitted");
  assert.equal(eventSuffix("hrm_demo.leave.submitted"), "leave.submitted");
  assert.equal(eventSuffix("hrm_demo.employee.document_expiring"), "employee.document_expiring");
  assert.equal(eventSuffix("hrm_demo.probation.ending"), "probation.ending");
  assert.equal(eventSuffix(null), "");
});

// HRM exposes a synthetic `default` company ref; the rule editor only offers
// real numeric company ids.
test("detects numeric company ids", () => {
  assert.equal(isNumericId(1), true);
  assert.equal(isNumericId("23"), true);
  assert.equal(isNumericId("default"), false);
  assert.equal(isNumericId(0), false);
  assert.equal(isNumericId("1abc"), false);
  assert.equal(isNumericId(undefined), false);
});
