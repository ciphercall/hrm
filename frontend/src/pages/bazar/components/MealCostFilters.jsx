import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { defaults, format } from "../mealCostFields";

// Period selectors, CSV report export এবং print mode button সাজায়।
export default function MealCostFilters({
  model,
  months,
  years,
  reportFields,
}) {
  const fields = [
    { key: "month", label: "Month", type: "select", options: months },
    { key: "year", label: "Year", type: "select", options: years },
  ].map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((current) => ({ ...current, [field.key]: value })),
  }));
  const csv = model.data.map((row) =>
    Object.fromEntries(
      reportFields.map(([key, label]) => [label, format(row, key)])
    )
  );
  return (
    <GlobalFilters
      title="Find meal costs"
      fields={fields}
      columns={2}
      loading={model.loading}
      onSearch={() => model.search(model.draft)}
      onReset={() => {
        const next = defaults();
        model.setDraft(next);
        model.search(next);
      }}
      onRefresh={model.refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <button
            type="button"
            className="global-filters-link global-filters-print"
            disabled={model.loading}
            onClick={() => model.setPrint((value) => !value)}
          >
            {model.print ? "Close Print" : "Print Viewer"}
          </button>
        </>
      }
    />
  );
}
