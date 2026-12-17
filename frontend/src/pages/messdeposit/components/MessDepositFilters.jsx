import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { statuses } from "../../bazar/bazarFields";
import { defaults, pdfColumns } from "../depositFields";

// Employee/dept/sector filters, CSV export, and print actions filter bar-এ রাখে।
export default function MessDepositFilters({ model }) {
  const defs = [
    { key: "messDepositId", label: "Deposit ID" },
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: model.sectors,
    },
    {
      key: "departmentId",
      label: "Department",
      type: "select",
      options: model.departments,
    },
    {
      key: "employeeId",
      label: "Employee",
      type: "select",
      options: model.employees,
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
      title="Find mess deposits"
      columns={4}
      fields={fields}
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
          <Renderer permissions={[permissions.messDeposit.print]}>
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
