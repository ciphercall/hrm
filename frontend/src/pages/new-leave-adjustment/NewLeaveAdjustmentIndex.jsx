import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import AdjustmentIndexFilters from "./components/AdjustmentIndexFilters";
import AdjustmentPrintView from "./components/AdjustmentPrintView";
import AdjustmentTable from "./components/AdjustmentTable";
import useLeaveAdjustmentIndex from "./hooks/useLeaveAdjustmentIndex";
import { defaults } from "./adjustmentFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./NewLeaveAdjustment.css";

// Submitted filter labels এবং requested scope report-এর print summary বানায়।
function printSections(model) {
  if (!model.report.filters) return [];
  const defs = [
    ["employee", "Employee"],
    ["year", "Leave year"],
    ["type", "Leave type"],
    ["status", "Status"],
    ["from", "Start date"],
    ["to", "End date"],
  ];
  const fields = defs
    .filter(([key]) => model.report.filters[key])
    .map(([key, label]) => ({
      label,
      value:
        model.options[key]?.find(
          (option) => String(option.value) === String(model.report.filters[key])
        )?.label || model.report.filters[key],
    }));
  fields.push({
    label: "Scope",
    value:
      model.scope === "all"
        ? "All filtered adjustments"
        : "Page " +
          model.report.page +
          " · " +
          model.report.rows.length +
          " of " +
          model.report.total +
          " adjustments",
  });
  return [{ title: "Applied filters", fields }];
}

// Leave adjustment index-এ page state, permission links, errors, table ও print যুক্ত করে।
export default function NewLeaveAdjustmentIndex({
  initialPrint = false,
  initialFilters,
}) {
  const model = useLeaveAdjustmentIndex(
    initialFilters || defaults(),
    initialPrint
  );
  const reduced = useReducedMotion();
  return (
    <div className="employee-list-page leave-adjustment-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE ADJUSTMENTS</h1>
          <p>Manage leave balance adjustments, reasons and approvals.</p>
        </div>
        <Renderer permissions={[permissions.newLeaveAdjustment.create]}>
          <Link
            className="employee-button primary"
            to="/new-leave-adjustment-create"
          >
            <Icon icon="heroicons:plus" />
            Add adjustment
          </Link>
        </Renderer>
      </header>
      <AdjustmentIndexFilters model={model} />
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
          <AdjustmentPrintView model={model} sections={printSections(model)} />
        ) : (
          <AdjustmentTable model={model} />
        )}
      </motion.div>
    </div>
  );
}
