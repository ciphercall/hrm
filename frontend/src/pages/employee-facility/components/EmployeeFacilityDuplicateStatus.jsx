import { employeeFacilityContent } from "../config/content";

/** নির্বাচিত employee-এর duplicate facility check-এর ফলাফল দেখায়। */
export default function EmployeeFacilityDuplicateStatus({
  employeeId,
  duplicate,
  onRetry,
}) {
  const content = employeeFacilityContent.form;
  if (!employeeId) return null;

  return (
    <div
      className={`facility-check ${
        duplicate.state === "error" || duplicate.state === "exists"
          ? "facility-check-error"
          : ""
      }`}
      role={
        duplicate.state === "error" || duplicate.state === "exists"
          ? "alert"
          : "status"
      }
    >
      {duplicate.state === "loading" ? (
        content.duplicateLoading
      ) : duplicate.state === "exists" ? (
        content.duplicateExists
      ) : duplicate.state === "error" ? (
        <>
          {content.duplicateError}
          <button type="button" onClick={onRetry}>
            {content.retryCheck}
          </button>
        </>
      ) : duplicate.state === "clear" ? (
        content.duplicateClear
      ) : (
        ""
      )}
    </div>
  );
}
