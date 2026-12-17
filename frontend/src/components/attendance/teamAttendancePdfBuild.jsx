import { pdf } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";
import TeamAttendancePdfDocument from "@/components/attendance/TeamAttendancePdfDocument";

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function yieldToMain() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function mergePdfBlobs(blobs) {
  const mergedPdf = await PDFDocument.create();
  for (const blob of blobs) {
    const bytes = await blob.arrayBuffer();
    const doc = await PDFDocument.load(bytes);
    const pages = await mergedPdf.copyPages(doc, doc.getPageIndices());
    pages.forEach((p) => mergedPdf.addPage(p));
  }
  const bytesOut = await mergedPdf.save();
  return new Blob([bytesOut], { type: "application/pdf" });
}

/** Summary rows per PDF chunk (smaller chunks = more frequent UI progress updates). */
const SUMMARY_CHUNK = 45;
/** Full-detail mode: employees per chunk (daily rows are heavy). */
const FULL_CHUNK = 3;

/**
 * Build a PDF blob, optionally merging multiple react-pdf renders so the main thread
 * can repaint progress between chunks (reduces “frozen” UI on large exports).
 *
 * @param {{ mode: 'summary'|'full', employees: array, metaBase: object, onProgress?: (done: number, total: number) => void }} opts
 */
export async function buildTeamAttendancePdfBlob({
  mode,
  employees,
  metaBase,
  onProgress,
}) {
  const list = employees ?? [];
  const total = list.length;
  if (total === 0) {
    return null;
  }

  const chunkSize = mode === "full" ? FULL_CHUNK : SUMMARY_CHUNK;
  const chunks = chunkArray(list, chunkSize);

  const report = (done) => {
    onProgress?.(done, total);
  };

  const renderChunk = async (
    chunk,
    chunkIndex,
    startIndexOneBased,
    endIndexOneBased
  ) => {
    const continuation = chunkIndex > 0;
    const meta = {
      ...metaBase,
      continuation,
      paginationNote: continuation ? undefined : metaBase.paginationNote,
      continuationNote: continuation
        ? `Continued (employees ${startIndexOneBased}–${endIndexOneBased} of ${total})`
        : undefined,
    };

    const doc = (
      <TeamAttendancePdfDocument mode={mode} employees={chunk} meta={meta} />
    );
    return pdf(doc).toBlob();
  };

  if (chunks.length === 1) {
    await yieldToMain();
    report(0);
    const blob = await renderChunk(chunks[0], 0, 1, total);
    report(total);
    return blob;
  }

  const blobs = [];
  let offset = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    await yieldToMain();
    const chunk = chunks[i];
    const start = offset + 1;
    const end = offset + chunk.length;
    blobs.push(await renderChunk(chunk, i, start, end));
    offset += chunk.length;
    report(offset);
  }

  await yieldToMain();
  return mergePdfBlobs(blobs);
}
