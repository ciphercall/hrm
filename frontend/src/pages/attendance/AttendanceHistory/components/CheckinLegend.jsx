import React from "react";
import Icon from "@/components/ui/Icon";

/**
 * Legend for the check-ins grid: day letters, the other-sector highlight,
 * the late badge, and the per-punch device/location icons.
 */
export default function CheckinLegend() {
  return (
    <div className="attendance-legend checkin-legend" aria-label="Check-ins legend">
      <span>
        <b className="attendance-mark attendance-P">P</b> Present — device of
        this sector
      </span>
      <span>
        <b className="attendance-mark attendance-P attendance-other-sector">P</b>{" "}
        Present — other sector's device
      </span>
      <span>
        <b className="attendance-mark attendance-A">A</b> Absent
      </span>
      <span>
        <b className="attendance-mark attendance-L">L</b> Leave
      </span>
      <span>
        <b className="attendance-mark attendance-H">H</b> Holiday
      </span>
      <span>
        <b className="attendance-mark">—</b> Not recorded / non-working
      </span>
      <span>
        <span className="checkin-late-badge checkin-late-badge--legend">
          <Icon icon="heroicons:clock" />
        </span>{" "}
        Late arrival
      </span>
      <span>
        <span className="checkin-legend-side checkin-legend-side--in">
          <Icon icon="heroicons:arrow-right-on-rectangle" />
        </span>{" "}
        Check-in
      </span>
      <span>
        <span className="checkin-legend-side checkin-legend-side--out">
          <Icon icon="heroicons:arrow-left-on-rectangle" />
        </span>{" "}
        Check-out
      </span>
      <span>
        <Icon icon="heroicons:finger-print" /> Registered device
      </span>
      <span>
        <Icon icon="heroicons:device-phone-mobile" /> Android app
      </span>
      <span>
        <Icon icon="heroicons:pencil-square" /> Manual entry
      </span>
      <span>
        <span className="checkin-pin checkin-pin--on">
          <Icon icon="heroicons:map-pin" />
        </span>{" "}
        Location captured — hover for map
      </span>
    </div>
  );
}
