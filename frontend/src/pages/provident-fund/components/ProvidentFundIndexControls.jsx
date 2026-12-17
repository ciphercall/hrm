import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";

// Search/reset/refresh controls ও CSV/print actions এক জায়গায় রাখে।
export default function ProvidentFundIndexControls({
  fields,
  filters,
  setFilters,
  loading,
  search,
  reset,
  refresh,
  csv,
  print,
  setPrint,
}) {
  return (
    <GlobalFilters
      title="Find provident funds"
      fields={fields}
      loading={loading}
      onSearch={search}
      onReset={reset}
      onRefresh={refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.providentFund.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
              onClick={() => setPrint((current) => !current)}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}
