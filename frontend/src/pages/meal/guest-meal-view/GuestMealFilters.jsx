import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { pdfColumns, validate } from "../guestMealFields";

// Sector/date filter এবং CSV ও print controls দেখাই।
export default function GuestMealFilters({ model }) {
  const fields = [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: model.sectors,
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
      title="Find guest meals"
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
