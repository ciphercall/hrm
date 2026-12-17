import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createPortal } from "react-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import BonusEmployeeTable from "./components/BonusEmployeeTable";
import BonusPrintView from "./components/BonusPrintView";
import BonusInputField from "./components/BonusInputField";
import useBonusApplication from "./hooks/useBonusApplication";
import { categories, durations, salaries, types, money, total } from "./bonusApplyFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./BonusApply.css";

// Bonus scope, calculation inputs, eligible employees and apply action-কে এক পাতায় দেখায়।
export default function Bonus() {
  const model = useBonusApplication();
  const [workspaceLeft, setWorkspaceLeft] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measureWorkspace = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setWorkspaceLeft(
          document.querySelector(".content-wrapper")?.getBoundingClientRect().left || 0
        );
      });
    };
    const workspace = document.querySelector(".content-wrapper");
    const resizeObserver = workspace ? new ResizeObserver(measureWorkspace) : null;
    const mutationObserver = workspace ? new MutationObserver(measureWorkspace) : null;
    resizeObserver?.observe(workspace);
    mutationObserver?.observe(workspace, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", measureWorkspace);
    measureWorkspace();
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("resize", measureWorkspace);
    };
  }, []);
  const eligibilityFields = [
    ["sectorId", "Sector", "select", model.sectors],
    ["durationType", "Duration type", "select", durations],
    ["durationValue", "Duration value", "number"],
    ["referenceDate", "Reference date", "date"],
  ];
  const bonusFields = [
    ["bonusName", "Bonus name", "text"],
    ["bonusCategory", "Category", "select", categories],
    ["bonusType", "Bonus type", "select", types],
    ...(model.form.bonusType === "percentage"
      ? [["salaryType", "Salary basis", "select", salaries]]
      : []),
    [
      "bonusAmount",
      model.form.bonusType === "percentage"
        ? "Bonus percentage"
        : "Flat bonus amount",
      "number",
    ],
  ];
  return (
    <div className={`employee-form-page bonus-apply-page ${model.rows.length ? "has-bonus-action-bar" : ""}`}>
      <header className="employee-page-heading">
        <div>
          <h1>APPLY EMPLOYEE BONUS</h1>
          <p>Choose eligible employees, calculate their bonus and review before applying.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/bonus-index">
          <span className="back-arrow-icon"><Icon icon="heroicons:arrow-left" /></span>
          Back
        </Link>
      </header>

      <section className="employee-form-content bonus-flat-content">
        <header>
          <h2>Bonus details</h2>
          <p>Set employee eligibility and bonus calculation details.</p>
        </header>
        {model.error && <div className="employee-error" role="alert">{model.error}</div>}
        {model.choiceError && (
          <div className="employee-error" role="alert">
            {model.choiceError}
            <button type="button" onClick={model.retrySectors}>Retry sectors</button>
          </div>
        )}
        <Renderer permissions={[permissions.bonus.create]}>
          <form onSubmit={(event) => { event.preventDefault(); void model.load(); }}>
            <fieldset disabled={model.saving || model.loading}>
              <section className="bonus-form-section">
                <h3>Employee eligibility</h3>
                <div className="employee-form-fields bonus-fields">
                  {eligibilityFields.map((field) => (
                    <BonusInputField key={field[0]} field={field} form={model.form} change={model.change} loading={model.loading} saving={model.saving} />
                  ))}
                </div>
              </section>
              {model.rows.length > 0 && (
                <section className="bonus-form-section">
                  <div className="bonus-calculation-heading">
                    <h3>Bonus calculation</h3>
                    <button
                      className="employee-button"
                      type="button"
                      onClick={model.recalculate}
                      disabled={model.loading || model.saving}
                    >
                      Calculate bonus
                    </button>
                  </div>
                  <div className="employee-form-fields bonus-fields">
                    {bonusFields.map((field) => (
                      <BonusInputField key={field[0]} field={field} form={model.form} change={model.change} loading={model.loading} saving={model.saving} />
                    ))}
                  </div>
                </section>
              )}
              <footer className="employee-form-footer">
                <span>{model.rows.length} eligible employees · Total bonus {money(total(model.rows))}</span>
                <div>
                  <button className="employee-button" type="submit" disabled={model.loading || model.saving}>
                    {model.loading ? "Loading…" : model.rows.length ? "Reload employees" : "Load employees"}
                  </button>
                </div>
              </footer>
            </fieldset>
          </form>
        </Renderer>
      </section>

      {model.rows.length > 0 && (
        createPortal(
          <div
            className="bonus-apply-fixed-actions"
            style={{ left: `${workspaceLeft}px` }}
          >
            <span>
              {model.rows.length} eligible employees · Total bonus {money(total(model.rows))}
            </span>
            <button
              className="employee-button primary"
              type="button"
              onClick={model.apply}
              disabled={!model.calculated || model.loading || model.saving}
            >
              {model.saving ? "Applying…" : "Apply bonus"}
            </button>
          </div>,
          document.body
        )
      )}
      {model.rows.length > 0 && (
        <>
          <div className="bonus-report-actions">
            <ExportCSV data={model.rows.map((row) => ({
              Employee: row.employeeName,
              "Employee ID": row.employeeId,
              Joined: row.fDate,
              "Gross salary": row.sGross,
              "Basic salary": row.basics,
              Bonus: row.calculatedBonus,
            }))} />
            <Renderer permissions={[permissions.bonus.print]}>
              <button className="employee-button" type="button" onClick={() => model.setPrint((value) => !value)} disabled={model.loading || model.saving}>
                <Icon icon="heroicons:printer" />
                {model.print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </div>
          {model.print ? <BonusPrintView model={model} /> : <BonusEmployeeTable model={model} />}
        </>
      )}
    </div>
  );
}
