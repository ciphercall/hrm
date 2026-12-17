import test from "node:test";
import assert from "node:assert/strict";
import { File } from "node:buffer";
import {
  candidatePayload,
  candidateName,
  pdfColumns,
  fileUrl,
} from "../src/pages/candidate/candidateFields.js";

test("editing without replacement files preserves existing uploads and zero values", () => {
  const payload = candidatePayload(
    { firstName: "Joy", experience: 0, expectedSalary: 0, status: "selected" },
    {},
    true
  );
  assert.equal(payload.get("_method"), "PATCH");
  assert.equal(payload.get("experience"), "0");
  assert.equal(payload.get("expectedSalary"), "0");
  assert.equal(payload.get("status"), "selected");
  assert.equal(payload.has("image"), false);
  assert.equal(payload.has("cvFile"), false);
});

test("create and edit send each selected file exactly once", () => {
  const files = {
    image: new File(["photo"], "photo.png"),
    cvFile: new File(["cv"], "cv.pdf"),
  };
  for (const edit of [false, true]) {
    const payload = candidatePayload({ firstName: "Joy" }, files, edit);
    assert.equal(payload.getAll("image").length, 1);
    assert.equal(payload.getAll("cvFile").length, 1);
    assert.equal(payload.get("cvFile").name, "cv.pdf");
    assert.equal(payload.has("_method"), edit);
  }
});

test("names, report zero values and document links display safely", () => {
  assert.equal(candidateName({ firstName: "Joy" }), "Joy");
  assert.equal(
    pdfColumns
      .find((column) => column.key === "qualification")
      .lines({ experience: 0 })[1],
    "Experience: 0"
  );
  assert.equal(fileUrl("javascript:alert(1)"), "");
  assert.equal(fileUrl("//example.com/cv.pdf"), "");
  assert.equal(fileUrl("/storage/cv.pdf"), "/storage/cv.pdf");
  assert.equal(
    fileUrl("https://example.com/cv.pdf"),
    "https://example.com/cv.pdf"
  );
});
