import React from "react";
import { Link } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { filterDefaults } from "../incrementFields";

// Heading, filters, print/export controls ও loading error messages দেখায়।
export default function IncrementIndexControls({
  fields,
  loading,
  search,
  refresh,
  csv,
  print,
  setPrint,
  setFilters,
  setQuery,
  setError,
  choiceError,
  setChoiceRetry,
  error,
}) {
  return (
    <>
      <header className="circular-page-heading">
        <div>
          <h1>INCREMENTS</h1>
          <p>Review employee salary changes, designations and approvals.</p>
        </div>
        <Renderer permissions={[permissions.increment.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/increment-create"
          >
            <Icon icon="heroicons:plus" />
            Add increment
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find increments"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={() => {
          const next = filterDefaults();
          setFilters(next);
          setQuery(next);
          setError("");
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.increment.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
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
            Retry choices
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" disabled={loading} onClick={refresh}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
