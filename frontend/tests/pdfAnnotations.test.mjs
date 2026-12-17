import test from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { PDFDocument } from "pdf-lib";
import {
  emptyHistory,
  commitMarks,
  undoMarks,
  redoMarks,
  hitStroke,
  buildAnnotatedPdf,
} from "../src/components/ui/pdfAnnotations.js";

const stroke = {
  id: "first",
  color: "#ff0000",
  width: 5,
  opacity: 1,
  points: [
    { x: 0.25, y: 0.25 },
    { x: 0.75, y: 0.75 },
  ],
};

test("drawing, clearing and erasing are reversible; a new edit replaces the redo branch", () => {
  const drawn = commitMarks(emptyHistory(), [stroke]);
  const cleared = commitMarks(drawn, []);
  assert.deepEqual(undoMarks(cleared).present, [stroke]);
  assert.deepEqual(redoMarks(undoMarks(cleared)).present, []);
  const undone = undoMarks(drawn);
  assert.deepEqual(undone.present, []);
  const newStroke = { ...stroke, id: "second" };
  const edited = commitMarks(undone, [newStroke]);
  assert.equal(edited.future.length, 0);
  assert.deepEqual(drawn.present, [stroke]);
});

test("eraser hits between sampled points and works across zoom levels", () => {
  assert.equal(hitStroke(stroke, { x: 0.5, y: 0.5 }, 1000, 700), true);
  assert.equal(hitStroke(stroke, { x: 0.5, y: 0.5 }, 2000, 1400), true);
  assert.equal(hitStroke(stroke, { x: 0.1, y: 0.9 }, 1000, 700), false);
});

test("marked export places strokes on the correct page with PDF coordinates and pen color", async () => {
  const source = await PDFDocument.create();
  source.addPage([200, 100]);
  source.addPage([200, 100]);
  const bytes = await source.save();
  const blob = await buildAnnotatedPdf(bytes, {
    2: commitMarks(emptyHistory(), [stroke]),
  });
  const result = await PDFDocument.load(await blob.arrayBuffer());
  assert.equal(result.getPageCount(), 2);
  assert.equal(result.getPages()[0].node.Contents(), undefined);
  const contents = result.getPages()[1].node.Contents();
  const operators = Array.from({ length: contents.size() }, (_, index) =>
    inflateSync(result.context.lookup(contents.get(index)).contents).toString()
  ).join("\n");
  assert.match(operators, /50 75 m/);
  assert.match(operators, /150 25 l/);
  assert.match(operators, /1 0 0 RG/);
  assert.match(operators, /1 w/);
});

test("a single click exports a visible dot, and an undone mark is excluded", async () => {
  const source = await PDFDocument.create();
  source.addPage([200, 100]);
  const bytes = await source.save();
  const dot = { ...stroke, points: [stroke.points[0]], opacity: 0.3 };
  const history = commitMarks(emptyHistory(), [dot]);
  const marked = await PDFDocument.load(
    await (await buildAnnotatedPdf(bytes, { 1: history })).arrayBuffer()
  );
  assert.ok(marked.getPages()[0].node.Contents());
  const undone = await PDFDocument.load(
    await (
      await buildAnnotatedPdf(bytes, { 1: undoMarks(history) })
    ).arrayBuffer()
  );
  assert.equal(undone.getPages()[0].node.Contents(), undefined);
});
