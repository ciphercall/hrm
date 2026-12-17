import Icon from "@/components/ui/Icon";
import { attendanceFormContent as content } from "../config/attendanceFormContent";

/** Form error, choice error এবং locked/existing/ZKTeco notice দেখায়। */
export default function AttendanceEntryBanners({
  error,
  choiceError,
  onRetryChoices,
  readOnly,
  batch,
  loadedKey,
  zkState,
  edit,
  onRetryZk,
}) {
  return (
    <>
      {error && (
        <div role="alert" className="employee-error">
          {error}
        </div>
      )}
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button type="button" onClick={onRetryChoices}>
            {content.retryChoices}
          </button>
        </div>
      )}
      {readOnly && (
        <div className="attendance-write-banner is-locked">
          <span className="attendance-write-banner-icon">
            <Icon icon="heroicons:lock-closed" />
          </span>
          <div className="attendance-write-banner-body">
            <strong>{content.readOnlyTitle}</strong>
            <p>{content.readOnlyDescription}</p>
          </div>
        </div>
      )}
      {!readOnly && batch && loadedKey && (
        <div className="attendance-write-banner is-info">
          <span className="attendance-write-banner-icon">
            <Icon icon="heroicons:arrow-path-rounded-square" />
          </span>
          <div className="attendance-write-banner-body">
            <strong>{content.existingTitle}</strong>
            <p>{content.existingDescription}</p>
          </div>
        </div>
      )}
      {zkState.status === "error" && loadedKey && !edit && (
        <div className="attendance-write-banner is-warning">
          <span className="attendance-write-banner-icon">
            <Icon icon="heroicons:exclamation-triangle" />
          </span>
          <div className="attendance-write-banner-body">
            <strong>{content.zkUnavailableTitle}</strong>
            <p>
              {zkState.error} {content.zkUnavailableDescription}
            </p>
          </div>
          <button type="button" onClick={onRetryZk}>
            {content.retry}
          </button>
        </div>
      )}
      {zkState.status === "empty" && loadedKey && !edit && (
        <div className="attendance-write-banner is-warning">
          <span className="attendance-write-banner-icon">
            <Icon icon="heroicons:exclamation-triangle" />
          </span>
          <div className="attendance-write-banner-body">
            <strong>{content.noPunchesTitle}</strong>
            <p>{content.noPunchesDescription}</p>
          </div>
        </div>
      )}
    </>
  );
}
