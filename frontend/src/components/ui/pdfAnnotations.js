import { PDFDocument, rgb, LineCapStyle } from "pdf-lib";

export const emptyHistory = () => ({ past: [], present: [], future: [] });
export const commitMarks = (history, marks) => ({
  past: [...history.past, history.present].slice(-100),
  present: marks,
  future: [],
});
export const undoMarks = (history) =>
  history.past.length
    ? {
        past: history.past.slice(0, -1),
        present: history.past.at(-1),
        future: [history.present, ...history.future],
      }
    : history;
export const redoMarks = (history) =>
  history.future.length
    ? {
        past: [...history.past, history.present],
        present: history.future[0],
        future: history.future.slice(1),
      }
    : history;

// Coordinates are fractions of the page, so marks stay aligned at every zoom.
export const hitStroke = (stroke, point, width, height) => {
  const p = { x: point.x * width, y: point.y * height };
  const tolerance = 8 + (stroke.width * width) / 2000;
  return stroke.points.some((value, index) => {
    const previous = stroke.points[Math.max(0, index - 1)];
    const a = { x: previous.x * width, y: previous.y * height };
    const b = { x: value.x * width, y: value.y * height };
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const t = length
      ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length))
      : 0;
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) <= tolerance;
  });
};

export const buildAnnotatedPdf = async (bytes, histories) => {
  const document = await PDFDocument.load(bytes);
  const pages = document.getPages();
  Object.entries(histories).forEach(([number, history]) => {
    const page = pages[Number(number) - 1];
    if (!page) return;
    const { width, height } = page.getSize();
    history.present.forEach((stroke) => {
      const hex = stroke.color.slice(1);
      const color = rgb(
        parseInt(hex.slice(0, 2), 16) / 255,
        parseInt(hex.slice(2, 4), 16) / 255,
        parseInt(hex.slice(4, 6), 16) / 255
      );
      const thickness = (stroke.width * width) / 1000;
      if (stroke.points.length === 1) {
        const point = stroke.points[0];
        page.drawCircle({
          x: point.x * width,
          y: (1 - point.y) * height,
          size: thickness / 2,
          color,
          opacity: stroke.opacity,
        });
      } else
        stroke.points.slice(1).forEach((point, index) => {
          const previous = stroke.points[index];
          page.drawLine({
            start: { x: previous.x * width, y: (1 - previous.y) * height },
            end: { x: point.x * width, y: (1 - point.y) * height },
            thickness,
            color,
            opacity: stroke.opacity,
            lineCap: LineCapStyle.Round,
          });
        });
    });
  });
  return new Blob([await document.save()], { type: "application/pdf" });
};
