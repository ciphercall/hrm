import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { workerTypes, workerStatuses } from "../contractFields";

const selectOptions = (values) => values.map(({ value, label }) => ({ value, label }));

export default function WorkerSearchPanel({
  filters,
  setFilters,
  loading,
  print,
  setPrint,
  workers,
  onSearch,
  onReset,
  onRefresh,
}) {
  const fields = [
    ["conWorkerId", "Worker ID", "text"],
    ["name", "Worker name", "text"],
    ["mobile", "Mobile", "text"],
    ["workerType", "Worker type", "select"],
    ["status", "Status", "select"],
    ["startDate", "From date", "date"],
    ["endDate", "To date", "date"],
  ].map(([key, label, type]) => ({
    key,
    label,
    type,
    value: filters[key],
    onChange: (value) => setFilters((current) => ({ ...current, [key]: value })),
    placeholder: type === "select" ? `All ${label.toLowerCase()}s` : `Enter ${label.toLowerCase()}`,
    options:
      key === "workerType"
        ? selectOptions(workerTypes)
        : key === "status"
          ? selectOptions(workerStatuses)
          : undefined,
  }));

  return (
    <GlobalFilters
      title="Find contractual workers"
      fields={fields}
      columns={4}
      loading={loading}
      onSearch={onSearch}
      onReset={onReset}
      onRefresh={onRefresh}
      actions={
        <>
          <ExportCSV data={workers} />
          <Renderer permissions={[permissions.contractualWorker.print]}>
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
