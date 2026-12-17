import dayjs from "dayjs";
import { Pdf } from "../bazar/BazarCommon";
import { period } from "../bazar/mealCostFields";
import { pdfColumns } from "./sectorSummaryFields";
import useSectorMealSummary from "./sector-meal-summary/useSectorMealSummary";
import SectorMealFilters from "./sector-meal-summary/SectorMealFilters";
import SectorMealOverview, {
  makeSectorMealTotals,
} from "./sector-meal-summary/SectorMealOverview";
import SectorMealDailyTotals from "./sector-meal-summary/SectorMealDailyTotals";
import "./SectorMealSummary.css";

// Sector meal report-এর page layout, filter ও print/table mode একত্র করি।
export default function SectorMealSummary({ initialPrint = false }) {
  const model = useSectorMealSummary(initialPrint);
  const { headers, rows } = model.report;
  const month = model.query ? period(model.query) : "";
  const caption = model.query
    ? `${model.sectors.find((sector) => String(sector.value) === String(model.query.sectorId))?.label || "Selected sector"} · ${dayjs(month + "-01").format("MMMM YYYY")}`
    : "Choose a sector and period to load the summary";
  const totals = makeSectorMealTotals(headers, rows);

  return (
    <div className="employee-list-page bazar-workspace sector-meal-summary sector-meal-overview-page">
      <header className="employee-page-heading">
        <div>
          <h1>SECTOR MEAL SUMMARY</h1>
          <p>{caption}</p>
        </div>
      </header>
      <SectorMealFilters
        model={model}
        rows={rows}
        month={{ headers, period: month }}
        loading={model.loading}
      />
      {(model.error || model.optionError) && (
        <div className="employee-error" role="alert">
          {model.error || model.optionError}
          <button
            type="button"
            onClick={() => model.setRetry((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {model.print ? (
        <Pdf
          title={`Sector Meal Summary · ${caption}`}
          filename={`sector-meals-${month}.pdf`}
          data={rows.length ? [...rows, totals] : []}
          totalRows={rows.length}
          columns={pdfColumns(headers, month)}
        />
      ) : (
        <SectorMealOverview
          key={JSON.stringify(model.query)}
          headers={headers}
          rows={rows}
          totals={totals}
          month={month}
          loading={model.loading}
        />
      )}
      {!model.print && rows.length > 0 && (
        <SectorMealDailyTotals
          headers={headers}
          totals={totals}
          month={month}
        />
      )}
    </div>
  );
}
