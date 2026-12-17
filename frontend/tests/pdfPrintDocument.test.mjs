import test from "node:test";
import assert from "node:assert/strict";
import { buildPrintHtml } from "../src/components/ui/pdfPrintDocument.js";

test("browser chooses the print orientation and each report page has a separate page break", () => {
  const html = buildPrintHtml(
    ["data:image/png;base64,AAAA", "data:image/png;base64,BBBB"],
    "Circular Report"
  );
  assert.match(html, /@page\s*\{\s*size: auto;/);
  assert.doesNotMatch(html, /size:\s*(landscape|portrait|A4)/);
  assert.equal((html.match(/<section/g) || []).length, 2);
  assert.match(html, /last-child \{ break-after: auto;/);
});

test("print document escapes the report title and rejects unsafe image sources", () => {
  const html = buildPrintHtml([], '<script>alert("test")</script>');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.throws(
    () => buildPrintHtml(["javascript:alert(1)"], "Report"),
    /Invalid print page/
  );
});

test("report orientation sets the print sheet without accepting arbitrary CSS", () => {
  assert.match(buildPrintHtml([], "Report", "portrait"), /size: A4 portrait;/);
  assert.match(
    buildPrintHtml([], "Report", "landscape"),
    /size: A4 landscape;/
  );
  assert.match(
    buildPrintHtml([], "Report", "portrait; color: red"),
    /size: auto;/
  );
});

test("oriented report images fit printable height instead of overflowing onto blank sheets", () => {
  for (const [orientation, height] of [
    ["landscape", "205.5mm"],
    ["portrait", "292.5mm"],
  ]) {
    const html = buildPrintHtml(
      ["data:image/png;base64,AAAA"],
      "Report",
      orientation
    );
    assert.ok(html.includes(`height: ${height}; overflow: hidden;`));
    assert.match(
      html,
      /\.print-page img \{ height: 100%; object-fit: contain;/
    );
  }
  assert.doesNotMatch(buildPrintHtml([], "Report"), /object-fit: contain/);
});
