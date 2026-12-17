import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { defaults } from "../probationFields";

// Eligibility filters, report actions ও query status messages দেখায়।
export default function ProbationControls({
  fields,
  loading,
  search,
  form,
  setForm,
  sectors,
  setError,
  query,
  refresh,
  csv,
  print,
  setPrint,
  choiceError,
  setChoiceRetry,
  error,
  meta,
}) {
  return (
    <>
      <header className="circular-page-heading">
        <div>
          <h1>PROBATION INCREMENT</h1>
          <p>
            Review eligible employees and prepare designation and salary
            proposals.
          </p>
        </div>
      </header>
      <GlobalFilters
        title="Find eligible employees"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={() => {
          setForm({ ...defaults(), sector: sectors[0]?.value || "" });
          setError("");
        }}
        onRefresh={query ? refresh : search}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.incrementProbation.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                disabled={!meta}
                aria-pressed={print}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button
            type="button"
            onClick={() => setChoiceRetry((current) => current + 1)}
          >
            Retry sectors
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          {query && (
            <button type="button" disabled={loading} onClick={refresh}>
              Retry
            </button>
          )}
        </div>
      )}
      {meta && (
        <div className="probation-filter-summary">
          <span>
            Sector <strong>{meta.sectorName}</strong>
          </span>
          <span>
            Duration <strong>{meta.duration} months</strong>
          </span>
          <span>
            Last count <strong>{meta.lastCount}</strong>
          </span>
          <span>
            Proposals are for this report; they are not saved to employee
            records.
          </span>
        </div>
      )}
    </>
  );
}
