import React, { useMemo } from "react";
import dayjs from "dayjs";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { detailFields, pdfColumns, statusOptions } from "../interviewFields";

// Interview filter controls, CSV export, and print mode button-কে shared bar-এ সাজায়।
export default function InterviewFilters({ model }) {
  const defs = [
    ["interviewId", "Interview ID", "text", "Enter interview ID"],
    ["candidate", "Candidate", "select", "All candidates", model.candidates],
    [
      "designation",
      "Job position",
      "select",
      "All positions",
      model.designations,
    ],
    ["status", "Status", "select", "All statuses", statusOptions],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ];
  const fields = defs.map(([key, label, type, placeholder, options]) => ({
    key,
    label,
    type,
    placeholder,
    options,
    value: model.filters[key],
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
      title="Find interviews"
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
        const next = {
          interviewId: "",
          candidate: "",
          designation: "",
          status: "",
          start: "",
          end: dayjs().format("YYYY-MM-DD"),
        };
        model.setFilters(next);
        model.setQuery((current) => ({ ...current, filters: next, page: 1 }));
      }}
      onRefresh={model.refresh}
      actions={
        <>
          <ExportCSV data={csv} />
          <Renderer permissions={[permissions.interview.print]}>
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
