import { dateLabel, value } from "../../attendanceFields";
import { attendanceFormContent as content } from "../config/attendanceFormContent";

/** Attendance save এবং ZKTeco re-apply confirmation modal দেখায়। */
export default function AttendanceEntryDialogs({
  confirmOpen,
  refreshOpen,
  saving,
  batch,
  rows,
  sectorOptions,
  shiftOptions,
  context,
  totals,
  onSetConfirmOpen,
  onSetRefreshOpen,
  onSave,
  onRefresh,
}) {
  return (
    <>
      {confirmOpen && (
        <div
          className="attendance-write-modal-backdrop"
          role="presentation"
          onClick={() => {
            if (!saving) onSetConfirmOpen(false);
          }}
        >
          <div
            className="attendance-write-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm attendance save"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="attendance-write-modal-eyebrow">
              {content.confirm}
            </span>
            <h3>
              {content.saveQuestion(
                batch ? content.update : content.save,
                rows.length
              )}
            </h3>
            <dl className="attendance-write-modal-facts">
              <div>
                <dt>{content.sector}</dt>
                <dd>
                  {value(
                    sectorOptions.find(
                      (option) => option.value === context.sectorId
                    )?.label
                  )}
                </dd>
              </div>
              <div>
                <dt>{content.shift}</dt>
                <dd>
                  {value(
                    shiftOptions.find(
                      (option) => option.value === context.shiftId
                    )?.label
                  )}
                </dd>
              </div>
              <div>
                <dt>{content.date}</dt>
                <dd>{dateLabel(context.date)}</dd>
              </div>
            </dl>
            <div className="attendance-write-modal-counts">
              <span className="attendance-write-chip present">
                {value(totals.Present)} {content.present}
              </span>
              <span className="attendance-write-chip absent">
                {value(totals.Absent)} {content.absent}
              </span>
              <span className="attendance-write-chip leave">
                {value(totals.Leave)} {content.leave}
              </span>
              <span className="attendance-write-chip holiday">
                {value(totals.Holiday)} {content.holiday}
              </span>
            </div>
            <div className="attendance-write-modal-actions">
              <button
                type="button"
                className="employee-button"
                disabled={saving}
                onClick={() => onSetConfirmOpen(false)}
              >
                {content.cancel}
              </button>
              <button
                type="button"
                className="employee-button attendance-write-save"
                disabled={saving}
                onClick={onSave}
              >
                {saving
                  ? content.saving
                  : batch
                    ? content.confirmUpdate
                    : content.confirmSave}
              </button>
            </div>
          </div>
        </div>
      )}
      {refreshOpen && (
        <div
          className="attendance-write-modal-backdrop"
          role="presentation"
          onClick={() => onSetRefreshOpen(false)}
        >
          <div
            className="attendance-write-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm ZKTeco refresh"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="attendance-write-modal-eyebrow">{content.zk}</span>
            <h3>{content.refreshQuestion}</h3>
            <p>{content.refreshDescription}</p>
            <div className="attendance-write-modal-actions">
              <button
                type="button"
                className="employee-button"
                onClick={() => onSetRefreshOpen(false)}
              >
                {content.cancel}
              </button>
              <button
                type="button"
                className="employee-button attendance-write-save"
                onClick={onRefresh}
              >
                {content.applyPunches}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
