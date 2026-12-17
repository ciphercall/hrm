import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { attendanceFormContent as content } from "../config/attendanceFormContent";

/** Load হওয়া row-এর অবস্থা ও save confirmation খোলার action দেখায়। */
export default function AttendanceEntryFooter({
  hasRows,
  rows,
  batch,
  saving,
  reading,
  loading,
  ready,
  onConfirm,
}) {
  return (
    <footer
      className={`attendance-write-actionbar${hasRows ? " is-sticky" : ""}`}
    >
      <span className="attendance-write-actionbar-info">
        {hasRows ? (
          <>
            <strong>
              {rows.length} {content.employees.toLowerCase()}
            </strong>{" "}
            {content.loaded}
            {batch && (
              <span className="attendance-write-actionbar-badge">
                {content.updatingExisting}
              </span>
            )}
          </>
        ) : (
          content.loadToBegin
        )}
      </span>
      <div className="attendance-write-actionbar-actions">
        <Link className="employee-button" to="/attendance">
          {content.cancel}
        </Link>
        <button
          type="button"
          className="employee-button attendance-write-save"
          disabled={!ready || saving || reading || loading}
          onClick={onConfirm}
        >
          {saving
            ? content.saving
            : batch
              ? content.updateAll
              : content.saveAll}
          <Icon icon="heroicons:check" />
        </button>
      </div>
    </footer>
  );
}
