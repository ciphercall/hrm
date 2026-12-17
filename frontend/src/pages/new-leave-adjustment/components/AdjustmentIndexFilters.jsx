import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { csvRows, defaults, statuses } from "../adjustmentFields";

// Filter bar-এ lookup fields, create link এবং CSV/print actions দেয়।
export default function AdjustmentIndexFilters({ model }) {
  const fields = [
    ["employee", "Employee", "select"],
    ["year", "Leave year", "select"],
    ["type", "Leave type", "select"],
    ["status", "Status", "select"],
    ["from", "Start date", "date"],
    ["to", "End date", "date"],
  ].map(([key, label, type]) => ({
    key,
    label,
    type,
    options: key === "status" ? statuses : model.options[key] || [],
    placeholder: "All " + label.toLowerCase() + "s",
    value: model.draft[key],
    onChange: (value) =>
      model.setDraft((current) => ({ ...current, [key]: value })),
  }));
  const records =
    model.print && model.scope === "all" ? model.printRows : model.report.rows;
  return (
    <GlobalFilters
      title="Find leave adjustment"
      columns={3}
      fields={fields}
      loading={model.loading || model.printLoading}
      onSearch={() => model.apply(model.draft)}
      onReset={() => {
        const next = defaults();
        model.setDraft(next);
        model.apply(next);
      }}
      onRefresh={model.retry}
      actions={
        <>
          <ExportCSV data={csvRows(records)} />
          <Renderer permissions={[permissions.newLeaveAdjustment.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              disabled={model.loading || !model.report.filters}
              onClick={() => model.setPrint((value) => !value)}
            >
              <Icon
                icon={model.print ? "heroicons:x-mark" : "heroicons:printer"}
              />
              {model.print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}
