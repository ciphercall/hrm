import React, { useMemo } from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { detailFields, pdfColumns, statusOptions } from "../candidateFields";

// Candidate filters, PDF-derived CSV fields, and permission-aware print action দেয়।
export default function CandidateFilters({ model }) {
  const fields = [
    ["code", "Candidate code"],
    ["name", "Candidate name"],
    ["phone", "Phone number"],
    ["circular", "Circular", "select", model.circulars],
    ["status", "Status", "select", statusOptions],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: model.filters[key],
    placeholder: type === "select" ? "All " + label.toLowerCase() + "s" : label,
    onChange: (value) =>
      model.setFilters((current) => ({ ...current, [key]: value })),
  }));
  const csv = useMemo(
    () =>
      model.rows.map((row) =>
        Object.fromEntries([
          ...pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ]),
          ...detailFields.map((field) => [field.label, field.value(row)]),
        ])
      ),
    [model.rows]
  );
  return (
    <GlobalFilters
      title="Find candidates"
      fields={fields}
      loading={model.loading}
      onSearch={() =>
        model.setQuery((current) => ({
          ...current,
          filters: { ...model.filters },
          page: 1,
        }))
      }
      onReset={() => {
        const empty = {
          code: "",
          name: "",
          phone: "",
          circular: "",
          status: "",
        };
        model.setFilters(empty);
        model.setQuery((current) => ({ ...current, filters: empty, page: 1 }));
      }}
      onRefresh={model.refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.candidate.print]}>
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
