import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { statuses } from "../../bazar/bazarFields";
import { defaults } from "../mealFields";
import { pdfColumns } from "../mealFields";

// Meal filters, CSV export, print toggle এবং reset actions দেয়।
export default function MealIndexFilters({ model }) {
  const defs = [
    { key: "mealId", label: "Meal ID" },
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: model.sectors,
    },
    { key: "status", label: "Status", type: "select", options: statuses },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ];
  const fields = defs.map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((current) => ({ ...current, [field.key]: value })),
  }));
  const csv = model.report.data.map((row) =>
    Object.fromEntries(
      pdfColumns.map((column) => [column.label, column.lines(row).join(" · ")])
    )
  );
  return (
    <GlobalFilters
      title="Find meals"
      fields={fields}
      columns={5}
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
          <Renderer permissions={[permissions.meal.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              disabled={model.loading}
              onClick={() => model.setPrint((value) => !value)}
            >
              {model.print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}
