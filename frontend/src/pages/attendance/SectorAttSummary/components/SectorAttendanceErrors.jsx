import { sectorSummaryContent } from "../config/sectorSummaryContent";

/** Sector option ও attendance load-এর error message এবং retry button দেখায়। */
export default function SectorAttendanceErrors({
  choicesError,
  error,
  query,
  loading,
  onRetryChoices,
  onRetryAttendance,
}) {
  return (
    <>
      {choicesError && (
        <div role="alert" className="sector-summary-error">
          {choicesError}
          <button type="button" onClick={onRetryChoices}>
            {sectorSummaryContent.retry}
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="sector-summary-error">
          {error}
          {query && (
            <button
              type="button"
              disabled={loading}
              onClick={onRetryAttendance}
            >
              {sectorSummaryContent.retry}
            </button>
          )}
        </div>
      )}
    </>
  );
}
