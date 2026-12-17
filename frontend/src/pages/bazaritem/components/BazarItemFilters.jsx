import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

// Name/ID search, units, CSV, and print button-কে shared filter bar-এ যুক্ত করে।
export default function BazarItemFilters({ model }) {
  const fields = [
    { key: "search", label: "Item name / ID", placeholder: "Search items" },
    { key: "unit", label: "Unit", type: "select", options: model.units },
  ].map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((current) => ({ ...current, [field.key]: value })),
  }));
  const csv = model.rows.map((row) => ({
    ID: row.id,
    Item: row.itemName,
    Unit: row.unit,
    Note: row.note,
  }));
  return (
    <GlobalFilters
      title="Find bazar items"
      columns={2}
      fields={fields}
      loading={model.loading}
      onSearch={() => {
        model.setQuery({ ...model.draft });
        model.setPrint(false);
      }}
      onReset={() => {
        const empty = { search: "", unit: "" };
        model.setDraft(empty);
        model.setQuery(empty);
        model.setPrint(false);
      }}
      onRefresh={model.refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.bazarItem.print]}>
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
