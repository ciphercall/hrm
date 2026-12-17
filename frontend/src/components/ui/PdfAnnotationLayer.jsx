import React, { useRef, useState } from "react";
import { hitStroke } from "./pdfAnnotations";

const PdfAnnotationLayer = ({
  marks,
  tool,
  color,
  thickness,
  ratio,
  onCommit,
}) => {
  const [draft, setDraft] = useState(null);
  const [erased, setErased] = useState(new Set());
  const gesture = useRef(null);
  const pointAt = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  };
  const eraseAt = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const point = pointAt(event);
    marks.forEach((stroke) => {
      if (hitStroke(stroke, point, rect.width, rect.height))
        gesture.current.erased.add(stroke.id);
    });
    setErased(new Set(gesture.current.erased));
  };
  const start = (event) => {
    if (!tool || event.button !== 0 || gesture.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {
      pointer: event.pointerId,
      tool,
      erased: new Set(),
      stroke: {
        id: crypto.randomUUID(),
        color,
        width: tool === "highlighter" ? thickness * 4 : thickness,
        opacity: tool === "highlighter" ? 0.3 : 1,
        points: [pointAt(event)],
      },
    };
    if (tool === "eraser") eraseAt(event);
    else setDraft({ ...gesture.current.stroke });
  };
  const move = (event) => {
    if (!gesture.current || gesture.current.pointer !== event.pointerId) return;
    if (gesture.current.tool === "eraser") eraseAt(event);
    else {
      gesture.current.stroke.points.push(pointAt(event));
      setDraft({
        ...gesture.current.stroke,
        points: [...gesture.current.stroke.points],
      });
    }
  };
  const finish = (event, cancel = false) => {
    const current = gesture.current;
    if (!current || current.pointer !== event.pointerId) return;
    if (!cancel) {
      if (current.tool === "eraser") {
        if (current.erased.size)
          onCommit(marks.filter((stroke) => !current.erased.has(stroke.id)));
      } else onCommit([...marks, current.stroke]);
    }
    gesture.current = null;
    setDraft(null);
    setErased(new Set());
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const height = ratio * 1000;
  return (
    <svg
      className={`global-pdf-annotations ${tool ? "is-drawing" : ""} ${tool === "eraser" ? "is-erasing" : ""}`}
      viewBox={`0 0 1000 ${height}`}
      aria-label="PDF drawing layer"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={(event) => finish(event, true)}
    >
      {[
        ...marks.filter((stroke) => !erased.has(stroke.id)),
        ...(draft ? [draft] : []),
      ].map((stroke) =>
        stroke.points.length === 1 ? (
          <circle
            key={stroke.id}
            cx={stroke.points[0].x * 1000}
            cy={stroke.points[0].y * height}
            r={stroke.width / 2}
            fill={stroke.color}
            opacity={stroke.opacity}
          />
        ) : (
          <path
            key={stroke.id}
            d={stroke.points
              .map(
                (point, index) =>
                  `${index ? "L" : "M"} ${point.x * 1000} ${point.y * height}`
              )
              .join(" ")}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.width}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={stroke.opacity}
          />
        )
      )}
    </svg>
  );
};
export default PdfAnnotationLayer;
