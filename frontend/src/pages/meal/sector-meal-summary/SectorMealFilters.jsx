import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { months, years } from "../../bazar/mealCostFields";
import { pdfColumns as sectorPdfColumns } from "../sectorSummaryFields";

// Sector, মাস ও বছর বেছে রিপোর্ট চালানো এবং CSV/print action দেখাই।
export default function SectorMealFilters({
  model,
  month,
  rows,
  loading,
  title = "Find sector meals",
  pdfColumns = sectorPdfColumns,
}) {
  const fields = [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: model.sectors,
    },
    { key: "month", label: "Month", type: "select", options: months },
    { key: "year", label: "Year", type: "select", options: years },
  ].map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) =>
      model.setDraft((old) => ({ ...old, [field.key]: value })),
  }));
  return (
    <GlobalFilters
      title={title}
      columns={3}
      fields={fields}
      loading={loading}
      onSearch={() => model.search(model.draft)}
      onReset={model.reset}
      onRefresh={() => model.setRetry((n) => n + 1)}
      actions={
        <>
          <ExportCSV
            data={rows.map((row) =>
              Object.fromEntries(
                pdfColumns(month.headers, month.period).map((column) => [
                  column.label,
                  column.lines(row).join(" · "),
                ])
              )
            )}
          />
          <button
            type="button"
            className="global-filters-link global-filters-print"
            disabled={loading || !model.query}
            onClick={() => model.setPrint((value) => !value)}
          >
            {model.print ? "Close Print" : "Print Viewer"}
          </button>
        </>
      }
    />
  );
}
