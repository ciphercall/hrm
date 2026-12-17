import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import { dateLabel, value } from "../../attendanceFields";

// Report-এর filters, exports, permission-based actions এবং load errors দেখায়।
export default function AttendanceSummaryFilters({
  fields,
  loading,
  syncing,
  onSearch,
  onReset,
  onRefresh,
  csv,
  canSync,
  onSync,
  canPrint,
  print,
  onTogglePrint,
  choiceError,
  onRetryChoices,
  error,
  report,
  page,
}) {
  return (
    <>
      <GlobalFilters
        title="Find attendance summary"
        fields={fields}
        loading={loading || syncing}
        onSearch={onSearch}
        onReset={onReset}
        onRefresh={onRefresh}
        actions={
          <>
            <ExportCSV data={csv} />
            {canSync && (
              <button
                type="button"
                className="global-filters-link"
                disabled={loading || syncing}
                onClick={onSync}
              >
                <Icon icon="heroicons:arrow-path-rounded-square" />
                {syncing ? "Syncing…" : "Leave Sync"}
              </button>
            )}
            {canPrint && (
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={onTogglePrint}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            )}
          </>
        }
      />
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button type="button" onClick={onRetryChoices}>
            Retry choices
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={onRefresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <p className="total-summary-period">
        {dateLabel(report.filters.start)} – {dateLabel(report.filters.end)} ·{" "}
        {value(report.meta.working_days_in_range)} Working days · Page {page}
      </p>
    </>
  );
}
