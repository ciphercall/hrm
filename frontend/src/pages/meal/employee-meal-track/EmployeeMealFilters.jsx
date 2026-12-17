import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { pdfColumns, validate } from "../employeeMealTrackFields";

// Employee এবং date range filter, refresh, CSV এবং print action দেখাই।
export default function EmployeeMealFilters({ model }) {
  const fields = [
    {
      key: "employeeId",
      label: "Employee",
      type: "select",
      options: model.employees,
    },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((old) => ({ ...old, [field.key]: value })),
  }));
  return (
    <GlobalFilters
      title="Find employee meals"
      columns={3}
      fields={fields}
      loading={model.loading}
      onSearch={model.search}
      onReset={model.reset}
      onRefresh={() => model.setRetry((value) => value + 1)}
      actions={
        <>
          <ExportCSV
            data={model.rows.map((row) =>
              Object.fromEntries(
                pdfColumns.map((column) => [
                  column.label,
                  column.lines(row).join(" · "),
                ])
              )
            )}
          />
          <button
            type="button"
            className="global-filters-link global-filters-print"
            disabled={model.loading || !model.query || !!validate(model.query)}
            onClick={() => model.setPrint((value) => !value)}
          >
            {model.print ? "Close Print" : "Print Viewer"}
          </button>
        </>
      }
    />
  );
}
