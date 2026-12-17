import React, { useId, useLayoutEffect, useRef, useState } from "react";

export default function FormStepConnector({
  activeStep,
  stepSelector,
  panelSelector,
}) {
  const ref = useRef(null);
  const gradient = `step-connector-${useId().replace(/:/g, "")}`;
  const [points, setPoints] = useState(null);
  useLayoutEffect(() => {
    const layout = ref.current?.parentElement;
    if (!layout) return;
    const measure = () => {
      const step = layout.querySelectorAll(stepSelector)[activeStep];
      const panel = layout.querySelector(panelSelector);
      if (!step || !panel) {
        setPoints(null);
        return;
      }
      const bounds = layout.getBoundingClientRect();
      const start = step.getBoundingClientRect();
      const end = panel.getBoundingClientRect();
      if (end.left <= start.right) {
        if (end.top < start.bottom) {
          setPoints(null);
          return;
        }
        setPoints({
          stacked: true,
          x1: start.right - bounds.left,
          y1: start.top + start.height / 2 - bounds.top,
          lane: bounds.width - 6,
          x2: end.left + end.width / 2 - bounds.left,
          y2: end.top - bounds.top,
        });
        return;
      }
      setPoints({
        x1: start.right - bounds.left,
        y1: start.top + start.height / 2 - bounds.top,
        x2: end.left - bounds.left,
        y2: end.top + end.height / 2 - bounds.top,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    [
      layout,
      ...layout.querySelectorAll(stepSelector),
      layout.querySelector(panelSelector),
    ]
      .filter(Boolean)
      .forEach((element) => observer.observe(element));
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [activeStep, stepSelector, panelSelector]);
  const bend = points ? (points.x2 - points.x1) * 0.55 : 0;
  const path = points?.stacked
    ? `M ${points.x1} ${points.y1} C ${points.lane} ${points.y1}, ${points.lane} ${points.y1}, ${points.lane} ${points.y1 + 12} L ${points.lane} ${points.y2 - 24} Q ${points.lane} ${points.y2 - 12}, ${points.lane - 12} ${points.y2 - 12} L ${points.x2 + 12} ${points.y2 - 12} Q ${points.x2} ${points.y2 - 12}, ${points.x2} ${points.y2}`
    : points
      ? `M ${points.x1} ${points.y1} C ${points.x1 + bend} ${points.y1}, ${points.x2 - bend} ${points.y2}, ${points.x2} ${points.y2}`
      : "";
  return (
    <svg
      ref={ref}
      className="form-step-connector"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ec4899" />
          <stop offset="55%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      {points && (
        <g>
          <path
            d={path}
            fill="none"
            stroke={`url(#${gradient})`}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle
            cx={points.x1}
            cy={points.y1}
            r="5"
            fill="#ec4899"
            stroke="#f8fafc"
            strokeWidth="1.8"
          />
          <circle
            cx={points.x2}
            cy={points.y2}
            r="5"
            fill="#6366f1"
            stroke="#f8fafc"
            strokeWidth="1.8"
          />
        </g>
      )}
    </svg>
  );
}
