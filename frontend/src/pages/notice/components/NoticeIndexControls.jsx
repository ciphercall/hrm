import React from "react";
import { Link } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { filterDefaults } from "../noticeFields";

// Page heading, filters, print/export actions এবং retry alerts একসাথে সাজায়।
export default function NoticeIndexControls({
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
          <h1>NOTICES</h1>
          <p>Manage notice schedules, departments and approval decisions.</p>
        </div>
        <Renderer permissions={[permissions.notice.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/notice-create"
          >
            <Icon icon="heroicons:plus" />
            Add notice
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find notices"
        fields={fields}
        columns={4}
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
            <Renderer permissions={[permissions.notice.print]}>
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
