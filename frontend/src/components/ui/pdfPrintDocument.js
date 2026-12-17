const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ]
  );

// Use the report layout as the print sheet size when supplied.
export const buildPrintHtml = (pages, title, orientation) => {
  // Fit both dimensions: landscape width alone exceeds the printable height
  // after margins, creating an overflow sheet between report pages.
  const pageHeight =
    orientation === "landscape"
      ? "205.5mm"
      : orientation === "portrait"
        ? "292.5mm"
        : null;
  return `<!doctype html>
<html><head><meta charset='utf-8'><title>${escapeHtml(title)}</title><style>
@page { size: ${orientation === "portrait" || orientation === "landscape" ? `A4 ${orientation}` : "auto"}; margin: 2mm; }
html, body { margin: 0; padding: 0; background: white; }
.print-page { break-inside: avoid; break-after: page; }
.print-page:last-child { break-after: auto; }
${
  pageHeight
    ? `.print-page { height: ${pageHeight}; overflow: hidden; }
.print-page img { height: 100%; object-fit: contain; }`
    : ""
}
img { display: block; width: 100%; height: auto; }
</style></head><body>${pages
    .map((source, index) => {
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(source))
        throw new Error("Invalid print page image.");
      return `<section class='print-page'><img src='${source}' alt='Report page ${index + 1}'></section>`;
    })
    .join("")}</body></html>`;
};

export const preparePrintDocument = async (blob, pdfjs, title, orientation) => {
  const task = pdfjs.getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
  });
  try {
    const document = await task.promise;
    const pages = [];
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = window.document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare the print page.");
      await page.render({
        canvasContext: context,
        viewport,
        background: "#ffffff",
      }).promise;
      pages.push(canvas.toDataURL("image/png"));
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
    }
    return buildPrintHtml(pages, title, orientation);
  } finally {
    await task.destroy();
  }
};
