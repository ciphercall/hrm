import dayjs from "dayjs";
import { Pdf } from "../bazar/BazarCommon";
import { period } from "../bazar/mealCostFields";
import { pdfColumns } from "./mealCostSummaryFields";
import useMealCostSummary from "./meal-cost-summary/useMealCostSummary";
import SectorMealFilters from "./sector-meal-summary/SectorMealFilters";
import SectorMealDailyTotals from "./sector-meal-summary/SectorMealDailyTotals";
import MealCostSummaryTable, {
  makeMealCostTotals,
} from "./meal-cost-summary/MealCostSummaryTable";
import "./SectorMealSummary.css";

// Meal cost summary page-এ report state, filter এবং print/table দেখানো সমন্বয় করি।
export default function MealCostSummary({ initialPrint = false }) {
  const model = useMealCostSummary(initialPrint);
  const { headers, rows } = model.report;
  const month = model.query ? period(model.query) : "";
  const caption = model.query
    ? `${model.sectors.find((sector) => String(sector.value) === String(model.query.sectorId))?.label || "Selected sector"} · ${dayjs(month + "-01").format("MMMM YYYY")}`
    : "Choose a sector and period to load the summary";
  const totals = makeMealCostTotals(headers, rows);

  return (
    <div className="employee-list-page bazar-workspace sector-meal-summary meal-cost-summary-page">
      <header className="employee-page-heading">
        <div>
          <h1>MEAL COST SUMMARY</h1>
          <p>{caption}</p>
        </div>
      </header>
      <SectorMealFilters
        model={model}
        rows={rows}
        month={{ headers, period: month }}
        loading={model.loading}
        title="Find meal costs"
        pdfColumns={pdfColumns}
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
          title={`Meal Cost Summary · ${caption}`}
          filename={`meal-cost-summary-${month}.pdf`}
          data={rows.length ? [...rows, totals] : []}
          totalRows={rows.length}
          columns={pdfColumns(headers, month)}
        />
      ) : (
        <MealCostSummaryTable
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
