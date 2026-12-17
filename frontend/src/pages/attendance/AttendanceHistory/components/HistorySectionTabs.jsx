import React from "react";

/**
 * Section switcher. Only sections switched on in the filter bar are offered.
 */
export default function HistorySectionTabs({ sections, active, counts, onChange }) {
  return (
    <nav className="attendance-history-tabs" aria-label="Attendance history sections">
      {sections.map((section) => {
        const count = counts?.[section.key];
        const isActive = active === section.key;
        return (
          <button
            key={section.key}
            type="button"
            className={`attendance-history-tab${isActive ? " is-active" : ""}`}
            aria-pressed={isActive}
            onClick={() => onChange(section.key)}
          >
            <span className="attendance-history-tab-label">{section.label}</span>
            {Number.isFinite(count) && (
              <span className="attendance-history-tab-count">{count}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
