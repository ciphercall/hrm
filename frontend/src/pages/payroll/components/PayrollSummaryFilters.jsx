import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { months, detailFields } from "../payrollSummaryFields";
import { sectorCodeText } from "../../../utils/sectorDisplay.js";

// Sector/month/year filters এবং report export/print actions দেখায়।
export default function PayrollSummaryFilters({ model, print, setPrint }) {
  const {
    filters,
    setFilters,
    sectors,
    loading,
    query,
    setQuery,
    rows,
    retry,
    retryChoices,
  } = model;
  const currentYear = new Date().getFullYear();
  const years = Array.from(
    { length: Math.max(8, currentYear - 2020 + 4) },
    (_, i) => ({ value: String(2021 + i), label: String(2021 + i) })
  );
  if (query.year && !years.some((row) => row.value === query.year))
    years.push({ value: query.year, label: query.year });
  const fields = [
    ["sector", "Sector", sectors],
    ["month", "Month", months],
    ["year", "Year", years],
  ].map(([key, label, options]) => ({
    key,
    label,
    type: "select",
    options,
    placeholder: `All ${label.toLowerCase()}s`,
    value: filters[key],
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  const csv = rows.map((row) =>
    Object.fromEntries([
      ["Sector", row.sectorName],
      ["Sector code", sectorCodeText(row)],
      ["Month", row.month],
      ...detailFields.map((field) => [field.label, field.value(row)]),
    ])
  );
  return (
    <>
      <GlobalFilters
        columns={3}
        title="Find payroll summaries"
        fields={fields}
        loading={loading}
        onSearch={() => setQuery({ ...filters })}
        onReset={() => {
          const next = { sector: "", month: "", year: "" };
          setFilters(next);
          setQuery(next);
        }}
        onRefresh={retry}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.payroll.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                onClick={() => setPrint((value) => !value)}
                aria-pressed={print}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {model.choiceError && (
        <div role="alert" className="employee-error">
          {model.choiceError}
          <button type="button" onClick={retryChoices}>
            Retry sectors
          </button>
        </div>
      )}
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button type="button" disabled={loading} onClick={retry}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
