import { attendanceLabels } from "../../sectorSummaryFields";
import { sectorSummaryContent } from "../config/sectorSummaryContent";

/** Attendance mark-এর color key ও অর্থ ব্যাখ্যা করে। */
export default function SectorAttendanceLegend() {
  return (
    <div className="attendance-legend">
      {Object.entries(attendanceLabels).map(([key, label]) => (
        <span key={key}>
          <b className={`attendance-mark attendance-${key}`}>{key}</b>
          {label}
        </span>
      ))}
      <span>
        <b className="attendance-mark">—</b>
        {sectorSummaryContent.notRecorded}
      </span>
    </div>
  );
}
