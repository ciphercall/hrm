import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import GlobalFilters from "@/components/ui/GlobalFilters";
import Icon from "@/components/ui/Icon";
import { sectorSummaryContent } from "../config/sectorSummaryContent";

/** Sector/date filter, search/reset এবং report export/print control দেখায়। */
export default function SectorAttendanceFilters({
  fields,
  loading,
  csv,
  print,
  canPrint,
  onSearch,
  onRefresh,
  onReset,
  onTogglePrint,
}) {
  return (
    <GlobalFilters
      title={sectorSummaryContent.filterTitle}
      fields={fields}
      loading={loading}
      onSearch={onSearch}
      onRefresh={onRefresh}
      onReset={onReset}
      actions={
        <>
          <ExportCSV data={csv} />
          <button
            type="button"
            className="global-filters-link global-filters-print"
            disabled={!canPrint || loading}
            aria-pressed={print}
            onClick={onTogglePrint}
          >
            <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
            {print
              ? sectorSummaryContent.printClose
              : sectorSummaryContent.printOpen}
          </button>
        </>
      }
    />
  );
}
