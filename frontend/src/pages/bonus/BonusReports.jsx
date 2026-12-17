import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import BonusRecordDetails from "./BonusRecordDetails";
import BonusReportFilters from "./components/BonusReportFilters";
import BonusReportPrint from "./components/BonusReportPrint";
import BonusReportTable from "./components/BonusReportTable";
import useBonusReports from "./hooks/useBonusReports";
import { filterRows, amountTotal } from "./bonusReportFields";
import { categories, types, money } from "./bonusApplyFields";
import { statuses } from "./bonusReportFields";
import "../employees/css/Employees.css";
import "./BonusReports.css";

// Group বা report filters অনুযায়ী summary sections-এ applied filters ও totals দেয়।
function reportSections(model, summary) {
  const filters = summary ? model.query : model.applied;
  const fields = model.fields
    .filter((field) => filters?.[field.key])
    .map((field) => ({
      label: field.label,
      value:
        field.options?.find((option) => option.value === filters[field.key])
          ?.label || filters[field.key],
    }));
  return [
    {
      title: "Report overview",
      inline: true,
      fontSize: 10,
      fields: [
        ...fields,
        {
          label: summary ? "Groups" : "Employees",
          value: String(model.filtered.length),
        },
        {
          label: "Total bonus",
          value: money(amountTotal(model.filtered, summary)),
        },
      ],
    },
  ].filter((section) => section.fields.length);
}

// Employee, grouped summary, and single bonus group reports একই shared workflow ব্যবহার করে।
export default function BonusReports({
  summary = false,
  initialPrint = false,
  initialFilters,
  group,
}) {
  const model = useBonusReports({
    summary,
    initialPrint,
    initialFilters,
    group,
  });
  const reduced = useReducedMotion();
  const filtered =
    summary || group ? filterRows(model.rows, model.query) : model.rows;
  const defs = [
    ...(!summary
      ? [{ key: "employee", label: "Employee", options: model.employees }]
      : []),
    { key: "sector", label: "Sector", options: model.sectors },
    { key: "category", label: "Bonus category", options: categories },
    { key: "type", label: "Bonus type", options: types },
    { key: "status", label: "Status", options: statuses },
    { key: "from", label: "Start date" },
    { key: "to", label: "End date" },
  ];
  model.filtered = filtered;
  model.fields = defs;
  model.sections = reportSections(model, summary);
  const refresh = model.refresh;
  if (model.selected)
    return (
      <BonusRecordDetails
        row={model.selected}
        onBack={() => model.setSelected(null)}
      />
    );
  const title = group
    ? "BONUS GROUP DETAILS"
    : summary
      ? "BONUS SUMMARIES"
      : "EMPLOYEE BONUSES";

  return (
    <div className="employee-list-page bonus-report-page">
      <header className="employee-page-heading">
        <div>
          <h1>{title}</h1>
          <p>
            {summary
              ? "Sector and date totals with group approval."
              : "Review employee bonuses, salary information and approvals."}
          </p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button"
            to={summary ? "/bonus-index" : "/bonus-summaries"}
          >
            {summary ? "Employee bonuses" : "Bonus summaries"}
          </Link>
          <Renderer permissions={[permissions.bonus.create]}>
            <Link className="employee-button primary" to="/bonus">
              <Icon icon="heroicons:plus" />
              Add employee bonus
            </Link>
          </Renderer>
          {group && (
            <Renderer permissions={[permissions.bonus.print]}>
              <button
                type="button"
                className="employee-button"
                onClick={() => model.setPrint((value) => !value)}
              >
                <Icon icon="heroicons:printer" />
                {model.print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          )}
        </div>
      </header>
      {!summary && !group && (
        <BonusReportFilters model={model} summary={summary} group={group} />
      )}
      {model.choiceError && (
        <div className="employee-error" role="alert">
          {model.choiceError}
          <button onClick={model.retryChoices}>Retry choices</button>
        </div>
      )}
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button disabled={model.loading} onClick={refresh}>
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
          <BonusReportPrint model={model} summary={summary} />
        ) : (
          <BonusReportTable
            model={model}
            summary={summary}
            refresh={refresh}
            reduced={reduced}
          />
        )}
      </motion.div>
    </div>
  );
}
