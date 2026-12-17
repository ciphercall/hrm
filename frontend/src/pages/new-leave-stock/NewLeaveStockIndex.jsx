import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import NewLeaveStockDetails from "./NewLeaveStockDetails";
import StockFilters from "./components/StockFilters";
import StockPrintView from "./components/StockPrintView";
import StockTable from "./components/StockTable";
import useLeaveStockIndex from "./hooks/useLeaveStockIndex";
import { defaults } from "./stockFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./NewLeaveStock.css";

// Applied filters-এর human-readable labels PDF-এ পাঠানোর জন্য সাজায়।
function printSections(model) {
  if (!model.report.filters) return [];
  const fields = [
    ["employee", "Employee"],
    ["year", "Leave year"],
    ["type", "Leave type"],
    ["from", "Start date"],
    ["to", "End date"],
  ];
  const applied = fields
    .filter(([key]) => model.report.filters[key])
    .map(([key, label]) => ({
      label,
      value:
        model.options[key]?.find(
          (option) => String(option.value) === String(model.report.filters[key])
        )?.label || model.report.filters[key],
    }));
  applied.push({
    label: "Scope",
    value:
      model.scope === "all"
        ? "All filtered stocks"
        : "Page " +
          model.report.page +
          " · " +
          model.report.rows.length +
          " of " +
          model.report.total +
          " stocks",
  });
  return [{ title: "Applied filters", fields: applied }];
}

// Leave stock index page-এ report state, detail selection, filters, and view mode যুক্ত করে।
export default function NewLeaveStockIndex({
  initialPrint = false,
  initialFilters,
}) {
  const model = useLeaveStockIndex(initialFilters || defaults(), initialPrint);
  const reduced = useReducedMotion();
  if (model.selected)
    return (
      <div className="stock-page">
        <NewLeaveStockDetails
          row={model.selected}
          onBack={() => model.setSelected(null)}
        />
      </div>
    );

  return (
    <div className="employee-list-page stock-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE STOCK</h1>
          <p>Review leave earned, used, adjusted and remaining balances.</p>
        </div>
      </header>
      <StockFilters model={model} />
      {model.choiceError && (
        <div className="employee-error" role="alert">
          {model.choiceError}
          <button onClick={model.retryChoices}>Retry choices</button>
        </div>
      )}
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button disabled={model.loading} onClick={model.retry}>
            Retry
          </button>
        </div>
      )}
      <motion.div
        key={model.print ? "print" : "table"}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        {model.print ? (
          <StockPrintView model={model} sections={printSections(model)} />
        ) : (
          <StockTable model={model} reduced={reduced} />
        )}
      </motion.div>
    </div>
  );
}
