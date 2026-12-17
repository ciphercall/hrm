import dayjs from "dayjs";
import Icon from "@/components/ui/Icon";
import { attendanceFormContent as content } from "../config/attendanceFormContent";

/** Sector/shift/date নির্বাচন ও date validation note দেখায়। */
export default function AttendanceEntryContext({
  edit,
  canBypass,
  bypass,
  context,
  sectorOptions,
  shiftOptions,
  loading,
  dateLoading,
  dateError,
  dateNote,
  dateTooOld,
  onChange,
  onLoad,
  onBypass,
  onRetryDate,
}) {
  return (
    <section
      className="attendance-write-loader"
      aria-label={content.filtersLabel}
    >
      <div className={`attendance-write-loader-grid${edit ? " is-edit" : ""}`}>
        {[
          ["sectorId", content.sector, sectorOptions],
          ["shiftId", content.shift, shiftOptions],
        ].map(([key, label, options]) => (
          <div className="attendance-write-field" key={key}>
            <label htmlFor={`attendance-${key}`}>{label} *</label>
            <select
              id={`attendance-${key}`}
              required
              disabled={edit || loading}
              value={context[key]}
              onChange={(event) => onChange(key, event.target.value)}
            >
              <option value="">{content.select(label)}</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="attendance-write-field">
          <label htmlFor="attendance-date">{content.date} *</label>
          <input
            id="attendance-date"
            required
            type="date"
            value={context.date}
            disabled={edit || dateLoading || loading || !(canBypass && bypass)}
            onChange={(event) => onChange("date", event.target.value)}
          />
        </div>
        {!edit && (
          <button
            type="button"
            className="attendance-write-load"
            onClick={onLoad}
            disabled={loading || dateLoading || Boolean(dateError)}
          >
            <Icon icon="heroicons:arrow-path" />
            {loading ? content.loading : content.loadAttendance}
          </button>
        )}
      </div>
      {!edit && (
        <div className="attendance-write-loader-notes">
          <span>
            <Icon icon="heroicons:information-circle" />
            {content.instructions}
          </span>
          {dateNote && (
            <span className="attendance-write-note-auto">
              <Icon icon="heroicons:calendar-days" />
              {content.autoSet}{" "}
              {dayjs(dateNote.approvedDate).format("DD MMM YYYY")} + 1)
            </span>
          )}
          {dateTooOld && !(canBypass && bypass) && (
            <span className="attendance-write-note-warning">
              <Icon icon="heroicons:exclamation-triangle" />
              This date is more than 72 hours old —{" "}
              {canBypass ? content.bypassRequired : content.permissionRequired}
            </span>
          )}
          {canBypass && (
            <label className="attendance-write-bypass">
              <input
                type="checkbox"
                checked={bypass}
                onChange={(event) => onBypass(event.target.checked)}
              />
              {content.bypass}
            </label>
          )}
          {dateLoading && <span role="status">{content.loadingNextDate}</span>}
          {dateError && (
            <div role="alert" className="employee-error">
              {dateError}
              <button type="button" onClick={onRetryDate}>
                {content.retryDate}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
