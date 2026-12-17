import React from "react";
import Icon from "@/components/ui/Icon";

/**
 * Stat tiles for the loaded attendance-history query.
 * Uses the page's existing card vocabulary; no new colors or type scale.
 */
export default function HistorySummaryCards({ meta, summary }) {
  const tiles = [
    {
      key: "employees",
      label: "Employees",
      value: meta?.employeeCount ?? 0,
      icon: "heroicons:users",
    },
    {
      key: "present",
      label: "Present days",
      value: summary?.presentDays ?? 0,
      icon: "heroicons:check-badge",
    },
    {
      key: "absent",
      label: "Absent days",
      value: summary?.absentDays ?? 0,
      icon: "heroicons:user-minus",
    },
    {
      key: "leave",
      label: "Leave records",
      value: summary?.leaveRecordCount ?? 0,
      icon: "heroicons:calendar-days",
    },
    {
      key: "late",
      label: "Late days",
      value: summary?.lateDays ?? 0,
      icon: "heroicons:clock",
    },
    {
      key: "edits",
      label: "Manual edits",
      value: summary?.manualEditCount ?? 0,
      icon: "heroicons:pencil-square",
    },
  ];

  return (
    <section className="attendance-history-summary" aria-label="Summary">
      {tiles.map((tile) => (
        <article
          key={tile.key}
          className={`attendance-history-tile attendance-history-tile--${tile.key}`}
        >
          <span className="attendance-history-tile-icon" aria-hidden="true">
            <Icon icon={tile.icon} />
          </span>
          <div>
            <p className="attendance-history-tile-label">{tile.label}</p>
            <strong className="attendance-history-tile-value">
              {tile.value}
            </strong>
          </div>
        </article>
      ))}
    </section>
  );
}
