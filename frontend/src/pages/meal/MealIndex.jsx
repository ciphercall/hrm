import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import MealIndexFilters from "./components/MealIndexFilters";
import MealOverviewTable from "./components/MealOverviewTable";
import MealPrintView from "./components/MealPrintView";
import useMealIndex from "./hooks/useMealIndex";
import { statuses } from "../bazar/bazarFields";
import "./Meal.css";

// Applied filters-কে PDF report-এ label/options lookup-এর জন্য ম্যাপ করে।
function mealFilterFields(model) {
  return [
    { key: "mealId", label: "Meal ID" },
    { key: "sectorId", label: "Sector", options: model.sectors },
    { key: "status", label: "Status", options: statuses },
    { key: "startDate", label: "From date" },
    { key: "endDate", label: "To date" },
  ];
}

// Meals page-এ list state, create link, filter panel ও print/table view যুক্ত করে।
export default function MealIndex({ initialPrint = false }) {
  const model = useMealIndex(initialPrint);
  const filters = mealFilterFields(model);
  return (
    <div className="employee-list-page bazar-workspace meal-page">
      <header className="employee-page-heading">
        <div>
          <h1>MEALS</h1>
          <p>Review employee, guest and other meals.</p>
        </div>
        <Renderer permissions={[permissions.meal.create]}>
          <Link className="employee-button primary" to="/create-meal">
            + Add meal
          </Link>
        </Renderer>
      </header>
      <MealIndexFilters model={model} />
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button onClick={model.refresh}>Retry</button>
        </div>
      )}
      {model.print ? (
        <MealPrintView model={model} filters={filters} />
      ) : (
        <MealOverviewTable model={model} />
      )}
    </div>
  );
}
