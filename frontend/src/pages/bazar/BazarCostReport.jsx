import React from "react";
import dayjs from "dayjs";
import MealCostFilters from "./components/MealCostFilters";
import MealCostPrint from "./components/MealCostPrint";
import MealCostTable from "./components/MealCostTable";
import { mealCostColumns } from "./components/mealCostColumns.jsx";
import useMealCostReport from "./hooks/useMealCostReport";
import {
  months,
  years,
  period,
  fields as reportFields,
} from "./mealCostFields";
import "./MealCostReport.css";

// Meal cost report-এ period, rows, columns ও summary context তৈরি করে।
export default function BazarCostReport({ initialPrint = false }) {
  const model = useMealCostReport(initialPrint);
  const currentPeriod = period(model.query);
  const caption = dayjs(currentPeriod + "-01").format("MMMM YYYY");
  const rows = model.data.map((row, index) => ({
    ...row,
    _reportId: row.id ?? row.sectorId ?? index,
  }));
  return (
    <div className="employee-list-page bazar-workspace meal-cost-page">
      <header className="employee-page-heading">
        <div>
          <h1>MEAL COST REPORT</h1>
          <p>Review sector meal counts and costs for {caption}.</p>
        </div>
      </header>
      <MealCostFilters
        model={model}
        months={months}
        years={years}
        reportFields={reportFields}
      />
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button type="button" onClick={model.refresh}>
            Retry
          </button>
        </div>
      )}
      {model.print ? (
        <MealCostPrint rows={rows} caption={caption} period={currentPeriod} />
      ) : (
        <MealCostTable
          rows={rows}
          columns={mealCostColumns}
          caption={caption}
        />
      )}
    </div>
  );
}
