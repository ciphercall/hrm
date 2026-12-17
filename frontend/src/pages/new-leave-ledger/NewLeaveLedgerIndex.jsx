import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import NewLeaveLedgerDetails from "./NewLeaveLedgerDetails";
import LedgerIndexFilters from "./components/LedgerIndexFilters";
import LedgerPrintView from "./components/LedgerPrintView";
import LedgerTable from "./components/LedgerTable";
import useLeaveLedgerIndex from "./hooks/useLeaveLedgerIndex";
import { defaults } from "./ledgerFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./NewLeaveLedger.css";

// Applied filter names ও requested print scope-কে PDF summary হিসেবে সাজায়।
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
        ? "All filtered ledgers"
        : "Page " +
          model.report.page +
          " · " +
          model.report.rows.length +
          " of " +
          model.report.total +
          " ledgers",
  });
  return [{ title: "Applied filters", fields: applied }];
}

// Leave ledger page-এ report query, details, filters, table এবং print view যুক্ত করে।
export default function NewLeaveLedgerIndex({
  initialPrint = false,
  initialFilters,
}) {
  const model = useLeaveLedgerIndex(initialFilters || defaults(), initialPrint);
  const reduced = useReducedMotion();
  if (model.selected)
    return (
      <div className="leave-ledger-page">
        <NewLeaveLedgerDetails
          row={model.selected}
          onBack={() => model.setSelected(null)}
        />
      </div>
    );

  return (
    <div className="employee-list-page leave-ledger-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE LEDGERS</h1>
          <p>Review leave transactions, day changes and their references.</p>
        </div>
      </header>
      <LedgerIndexFilters model={model} />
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
          <LedgerPrintView model={model} sections={printSections(model)} />
        ) : (
          <LedgerTable model={model} reduced={reduced} />
        )}
      </motion.div>
    </div>
  );
}
