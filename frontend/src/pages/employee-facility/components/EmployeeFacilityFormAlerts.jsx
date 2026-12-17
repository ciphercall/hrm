import { employeeFacilityContent } from "../config/content";

/** Load error, choice error এবং duplicate-check-এর অবস্থা form-এ দেখায়। */
export default function EmployeeFacilityFormAlerts({
  edit,
  loaded,
  error,
  optionsError,
  onRetryLoad,
  onRetryChoices,
}) {
  const content = employeeFacilityContent.form;

  return (
    <>
      {error && (
        <div role="alert" className="employee-error">
          {error}
          {edit && !loaded && (
            <button type="button" onClick={onRetryLoad}>
              {content.retry}
            </button>
          )}
        </div>
      )}
      {optionsError && (
        <div role="alert" className="employee-error">
          {optionsError}
          <button type="button" onClick={onRetryChoices}>
            {content.retryChoices}
          </button>
        </div>
      )}
    </>
  );
}
