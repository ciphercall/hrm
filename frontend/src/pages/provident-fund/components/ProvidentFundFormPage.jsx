import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import ProvidentFundFormFields from "./ProvidentFundFormFields";
import ProvidentFundReview from "./ProvidentFundReview";

// Step navigation এবং form data/actions-কে page layout-এ সাজায়।
export default function ProvidentFundFormPage({ model }) {
  const {
    edit,
    groups,
    form,
    change,
    employeeOptions,
    choiceError,
    retry,
    retryChoices,
    fund,
    amounts,
    balances,
    review,
    record,
    submit,
    submitStep,
  } = model;
  return (
    <div
      className={`employee-form-page ${!edit ? "fund-withdraw-single-page" : ""}`}
    >
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit provident fund" : "Withdraw provident fund"}</h1>
          <p>Set the fund scope and schedule, then review before saving.</p>
        </div>
        <Link
          className="employee-button back-arrow-button"
          to="/provident-fund"
        >
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>{edit ? "Provident fund details" : "Withdrawal details"}</h2>
            <p>Enter employee, fund and withdrawal information.</p>
          </header>
          {(record.error || submit.error) && (
            <div role="alert" className="employee-error">
              {record.error || submit.error}
              {edit && !record.loaded && (
                <button type="button" onClick={retry}>
                  Retry
                </button>
              )}
            </div>
          )}
          {choiceError && (
            <div role="alert" className="employee-error">
              {choiceError}
              <button type="button" onClick={retryChoices}>
                Retry employees
              </button>
            </div>
          )}
          {fund.loading && <p role="status">Loading employee fund balances…</p>}
          {fund.error && (
            <div role="alert" className="employee-error">
              {fund.error}
              <button
                type="button"
                onClick={() => fund.loadInfo(form.employeeId)}
              >
                Retry balance
              </button>
            </div>
          )}
          {record.reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading provident fund…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submitStep}>
              <fieldset
                disabled={submit.saving || !record.loaded || fund.loading}
              >
                <ProvidentFundFormFields
                  fields={groups.flatMap((group) => group.fields)}
                  form={form}
                  errors={submit.errors}
                  employees={employeeOptions}
                  change={change}
                />
                <ProvidentFundReview
                  edit={edit}
                  info={fund.info}
                  step={2}
                  balances={balances}
                  review={review}
                  amounts={amounts}
                />
                <footer className="employee-form-footer">
                  <button type="submit" className="employee-button primary">
                    {submit.saving
                      ? "Saving…"
                      : edit
                        ? "Update fund"
                        : "Withdraw fund"}
                  </button>
                </footer>
              </fieldset>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
