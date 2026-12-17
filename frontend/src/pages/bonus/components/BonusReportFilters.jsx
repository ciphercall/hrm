import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { categories, types } from "../bonusApplyFields";
import { defaults, statuses, csvRows } from "../bonusReportFields";

// Bonus report lookup filters, CSV export, and print toggle-কে shared filter bar-এ যুক্ত করে।
export default function BonusReportFilters({ model, summary, group }) {
  const defs = [
    ...(!summary
      ? [
          {
            key: "employee",
            label: "Employee",
            type: "select",
            options: model.employees,
          },
        ]
      : []),
    { key: "sector", label: "Sector", type: "select", options: model.sectors },
    {
      key: "category",
      label: "Bonus category",
      type: "select",
      options: categories,
    },
    { key: "type", label: "Bonus type", type: "select", options: types },
    { key: "status", label: "Status", type: "select", options: statuses },
    { key: "from", label: "Start date", type: "date" },
    { key: "to", label: "End date", type: "date" },
  ];
  const fields = defs.map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((current) => ({ ...current, [field.key]: value })),
  }));
  return (
    <GlobalFilters
      title={summary ? "Find bonus summaries" : "Find employee bonuses"}
      fields={fields}
      columns={4}
      loading={model.loading}
      onSearch={() => {
        const message = requireValidate(model.draft);
        if (message) {
          model.setError(message);
          return;
        }
        model.setQuery({ ...model.draft });
        model.setPrint(false);
      }}
      onReset={() => {
        const next = { ...defaults(), ...(summary || group ? { to: "" } : {}) };
        model.setDraft(next);
        model.setQuery(next);
        model.setPrint(false);
      }}
      onRefresh={model.refresh}
      actions={
        <>
          <ExportCSV data={csvRows(model.filtered, summary)} />
          {!group && (
            <Renderer permissions={[permissions.bonus.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                onClick={() => model.setPrint((value) => !value)}
              >
                <Icon icon="heroicons:printer" />
                {model.print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          )}
        </>
      }
    />
  );
}

// Search-এ আগের date validation rule-ই প্রয়োগ করে।
function requireValidate(filters) {
  return filters.from && filters.to && filters.from > filters.to
    ? "End date must be on or after Start date."
    : "";
}
