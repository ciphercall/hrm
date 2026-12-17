import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import FundClosingFields from "./FundClosingFields";
import FundClosingReview from "./FundClosingReview";

// Fund closing-এর এক-page form, alerts ও print view একত্র করে।
export default function FundClosingPage({
  model,
  printRef,
  printView,
  printFrame,
}) {
  const {
    form,
    range,
    reading,
    loaded,
    error,
    readError,
    retryRange,
    saving,
    complete,
    change,
    submit,
    review,
  } = model;
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>CLOSE PROVIDENT FUND</h1>
          <p>
            Review the closing period and interest rate before closing the fund
            cycle.
          </p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/provident-fund"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.providentFund.print]}>
            <button
              type="button"
              className="employee-button"
              onClick={printView}
            >
              <Icon icon="heroicons:printer" />
              Print review
            </button>
          </Renderer>
        </div>
      </header>
      <div className="employee-form-layout fund-close-single-page">
        <section className="employee-form-content">
          <header>
            <h2>Closing period and interest rate</h2>
            <p>
              Review the available range, set the interest rate, then close the
              fund cycle.
            </p>
          </header>
          {readError && (
            <div role="alert" className="employee-error">
              {readError}
              <button
                type="button"
                disabled={reading || saving}
                onClick={retryRange}
              >
                Retry range
              </button>
            </div>
          )}
          {error && (
            <div role="alert" className="employee-error">
              {error}
            </div>
          )}
          {complete && <p role="status">This cycle was closed successfully.</p>}
          {reading && !loaded ? (
            <div role="status" className="employee-form-skeleton">
              Loading closing range…
              {Array.from({ length: 3 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || reading || !loaded}>
                <FundClosingFields
                  form={form}
                  range={range}
                  change={change}
                  retryRange={retryRange}
                />
                <FundClosingReview printRef={printRef} review={review} />
                <footer className="employee-form-footer">
                  <div>
                    <button
                      type="submit"
                      className="employee-button primary"
                      disabled={complete}
                    >
                      {saving
                        ? "Closing…"
                        : complete
                          ? "Cycle closed"
                          : "Close fund cycle"}
                      <Icon icon="heroicons:arrow-right" />
                    </button>
                  </div>
                </footer>
              </fieldset>
            </form>
          )}
        </section>
      </div>
      {printFrame}
    </div>
  );
}
