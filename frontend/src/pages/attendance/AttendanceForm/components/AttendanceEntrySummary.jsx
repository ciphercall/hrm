import Icon from "@/components/ui/Icon";
import { attendanceTypes } from "../../attendanceFields";
import { meditationOptions } from "../config/attendanceForm";
import { attendanceFormContent as content } from "../config/attendanceFormContent";

/** Attendance totals, bulk-fill controls এবং ZKTeco refresh action দেখায়। */
export default function AttendanceEntrySummary({
  rows,
  totals,
  punches,
  hasRows,
  loading,
  saving,
  readOnly,
  onApplyAll,
  onOpenRefresh,
}) {
  return (
    <div className="attendance-write-toolbar">
      <div className="attendance-write-stats">
        <span className="attendance-write-chip">
          {rows.length} {content.employees}
        </span>
        <span className="attendance-write-chip present">
          {totals.Present} {content.present}
        </span>
        <span className="attendance-write-chip absent">
          {totals.Absent} {content.absent}
        </span>
        <span className="attendance-write-chip leave">
          {totals.Leave} {content.leave}
        </span>
        <span className="attendance-write-chip holiday">
          {totals.Holiday} {content.holiday}
        </span>
        {punches > 0 && (
          <span className="attendance-write-chip zk">
            {punches} {content.withZkPunch}
          </span>
        )}
      </div>
      {hasRows && (
        <div className="attendance-write-quick">
          <label>
            {content.setAttendanceAll}
            <select
              defaultValue=""
              disabled={saving || readOnly}
              onChange={(event) => {
                onApplyAll("attendanceType", event.target.value);
                event.target.value = "";
              }}
            >
              <option value="">{content.chooseAttendance}</option>
              {attendanceTypes
                .filter((type) => type !== "Leave")
                .map((type) => (
                  <option key={type}>{type}</option>
                ))}
            </select>
          </label>
          <label>
            {content.setMeditationAll}
            <select
              defaultValue=""
              disabled={saving || readOnly}
              onChange={(event) => {
                onApplyAll("meditation", event.target.value);
                event.target.value = "";
              }}
            >
              <option value="">{content.chooseMeditation}</option>
              {meditationOptions.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="attendance-write-refresh"
            disabled={saving || readOnly || loading}
            onClick={onOpenRefresh}
          >
            <Icon icon="heroicons:arrow-path" />
            {content.refreshZk}
          </button>
        </div>
      )}
    </div>
  );
}
