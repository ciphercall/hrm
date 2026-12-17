import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";

// Search, reset, export এবং load-error controls একই জায়গায় রাখে।
export default function TeamAttendanceFilters({
  fields,
  loading,
  printLoading,
  onSearch,
  onReset,
  onRefresh,
  applied,
  result,
  csvData,
  print,
  onTogglePrint,
  sectorError,
  employeeError,
  onRetryOptions,
  error,
  onRetry,
}) {
  return (
    <>
      <GlobalFilters
        title="Find employee attendance details"
        fields={fields}
        loading={loading || printLoading}
        onSearch={onSearch}
        onReset={onReset}
        onRefresh={onRefresh}
        actions={
          <>
            <ExportCSV data={csvData} />
            <button
              type="button"
              className="global-filters-link global-filters-print"
              disabled={
                !applied ||
                result.applied !== applied ||
                loading ||
                !result.rows.length
              }
              aria-pressed={print}
              onClick={onTogglePrint}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </>
        }
      />
      {(sectorError || employeeError) && (
        <div role="alert" className="employee-error">
          {sectorError || employeeError}
          <button type="button" onClick={onRetryOptions}>
            Retry options
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" disabled={loading} onClick={onRetry}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
