import { useCallback, useLayoutEffect, useRef, useState } from "react";

/** Long table notes stay compact until the user expands them. */
export default function EmployeeFacilityNoteCell({ note }) {
  const text = String(note ?? "").trim();
  const textRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);

  const measure = useCallback(() => {
    const element = textRef.current;
    if (!element || expanded) return;
    setCanExpand(element.scrollHeight > element.clientHeight + 1);
  }, [expanded]);

  useLayoutEffect(() => {
    if (expanded) return undefined;
    measure();
    const element = textRef.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [expanded, measure, text]);

  if (!text) return <span>—</span>;

  return (
    <div className="facility-note-cell">
      <div
        ref={textRef}
        className={`facility-note-text${expanded ? " is-expanded" : ""}`}
      >
        {text}
      </div>
      {canExpand && (
        <button
          type="button"
          className="facility-note-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? "Show less" : "Show more..."}
        </button>
      )}
    </div>
  );
}
