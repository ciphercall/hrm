import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeBdPhone,
  recipientTypeLabel,
  renderPreview,
  segmentCount,
  statusLabel,
  statusTone,
} from "../src/pages/sms-send/smsSendFields.js";

test("normalizeBdPhone accepts local, country-coded and plus-prefixed numbers", () => {
  assert.equal(normalizeBdPhone("01712345678"), "8801712345678");
  assert.equal(normalizeBdPhone("8801712345678"), "8801712345678");
  assert.equal(normalizeBdPhone("+880 1712-345678"), "8801712345678");
  assert.equal(normalizeBdPhone(" 01712-345 678 "), "8801712345678");
});

test("normalizeBdPhone rejects blank, short and foreign numbers", () => {
  assert.equal(normalizeBdPhone(""), "");
  assert.equal(normalizeBdPhone(null), "");
  assert.equal(normalizeBdPhone(undefined), "");
  assert.equal(normalizeBdPhone("0171234567"), "");
  assert.equal(normalizeBdPhone("1712345678"), "");
  assert.equal(normalizeBdPhone("+1 415 555 0132"), "");
});

test("segmentCount keeps one segment up to 160 characters", () => {
  assert.equal(segmentCount(""), 1);
  assert.equal(segmentCount("a".repeat(160)), 1);
  assert.equal(segmentCount("a".repeat(161)), 2);
  assert.equal(segmentCount("a".repeat(900)), 6);
});

test("segmentCount counts emoji by code point", () => {
  assert.equal(segmentCount("😀".repeat(160)), 1);
  assert.equal(segmentCount("😀".repeat(161)), 2);
});

test("renderPreview substitutes name, code and phone", () => {
  assert.equal(
    renderPreview("Hi {name}, code {code} · {phone}", {
      name: "Karim",
      code: "D-102",
      phone: "8801712345678",
    }),
    "Hi Karim, code D-102 · 8801712345678"
  );
  assert.equal(
    renderPreview("{name} ({code})", { name: "Karim", meta: { code: "D-9" } }),
    "Karim (D-9)"
  );
});

test("renderPreview keeps placeholders without a value", () => {
  assert.equal(
    renderPreview("Hi {name}", { phone: "8801712345678" }),
    "Hi {name}"
  );
  assert.equal(renderPreview("", { name: "Karim" }), "");
  assert.equal(renderPreview("Plain text", null), "Plain text");
});

test("statusLabel humanises every stored status", () => {
  assert.equal(statusLabel("pending"), "Pending");
  assert.equal(statusLabel("sent"), "Sent");
  assert.equal(statusLabel("failed"), "Failed");
  assert.equal(statusLabel("skipped"), "Skipped");
  assert.equal(statusLabel("dry_run"), "Dry run");
  assert.equal(statusLabel(""), "Unknown");
});

test("statusTone maps statuses and recipient types to badge tones", () => {
  assert.equal(statusTone("sent"), "approved");
  assert.equal(statusTone("failed"), "declined");
  assert.equal(statusTone("pending"), "pending");
  assert.equal(statusTone("dry_run"), "authorized");
  assert.equal(statusTone("skipped"), "inactive");
  assert.equal(statusTone("dealer"), "selected");
  assert.equal(statusTone("vendor"), "waiting");
  assert.equal(statusTone("unknown-value"), "inactive");
});

test("recipientTypeLabel falls back for empty and custom types", () => {
  assert.equal(recipientTypeLabel("dealer"), "Dealer");
  assert.equal(recipientTypeLabel("vendor"), "Vendor");
  assert.equal(recipientTypeLabel("employee"), "Employee");
  assert.equal(recipientTypeLabel(""), "Recipient");
  assert.equal(recipientTypeLabel("supplier_group"), "Supplier group");
});
