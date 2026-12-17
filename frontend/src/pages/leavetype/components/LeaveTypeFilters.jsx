import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { defaults, yes } from "../leaveTypeFields";

// Search fields, company lookup, CSV, print, and filter reset controls সাজায়।
export default function LeaveTypeFilters({ model }) {
  const definitions = [
    { key: "search", label: "Name / Code", placeholder: "Search name or code" },
    {
      key: "company",
      label: "Company",
      type: "select",
      options: model.companies,
    },
    {
      key: "paid",
      label: "Payment",
      type: "select",
      options: [
        { value: "1", label: "Paid" },
        { value: "0", label: "Unpaid" },
      ],
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      options: ["pending", "approved", "declined"].map((value) => ({
        value,
        label: value,
      })),
    },
  ];
  const fields = definitions.map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((current) => ({ ...current, [field.key]: value })),
  }));
  const csv = model.filtered.map((row) => ({
    Name: row.lName,
    Code: row.code,
    Company: row.company?.nameEn,
    Days: row.days,
    Paid: yes(row.isPaid),
    "Yearly reset": yes(row.resetYearly),
    "Allow negative": yes(row.allowNegative),
    Description: row.description,
    Status: row.status,
  }));
  return (
    <GlobalFilters
      title="Find leave types"
      columns={4}
      fields={fields}
      loading={model.loading}
      onSearch={() => {
        model.setQuery({ ...model.draft });
        model.setPrint(false);
      }}
      onReset={() => {
        model.setDraft(defaults());
        model.setQuery(defaults());
      }}
      onRefresh={model.retry}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.leaveType.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={model.print}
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
