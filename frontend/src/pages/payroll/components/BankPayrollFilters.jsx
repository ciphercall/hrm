import React from "react";
import ReactSelect from "react-select";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { months } from "../payrollSummaryFields";
import { bankFields } from "../bankPayrollFields";

// Multiselect, month/year/payment filters এবং print/export actions render করে।
export default function BankPayrollFilters({ model, print, setPrint }) {
  const {
    filters,
    setFilters,
    sectors,
    loading,
    rows,
    query,
    setQuery,
    retry,
    retryChoices,
  } = model;
  const years = Array.from(
    { length: Math.max(8, new Date().getFullYear() - 2020 + 4) },
    (_, i) => ({ value: String(2021 + i), label: String(2021 + i) })
  );
  const change = (key, input) =>
    setFilters((current) => ({ ...current, [key]: input }));
  const fields = [
    {
      key: "sectors",
      label: "Sectors",
      render: ({ inputId }) => (
        <ReactSelect
          inputId={inputId}
          instanceId="bank-payroll-sectors"
          className="bank-payroll-sector-select"
          classNamePrefix="bank-sector"
          isMulti
          options={sectors}
          value={filters.sectors.map(
            (id) =>
              sectors.find((option) => option.value === String(id)) || {
                value: String(id),
                label: "Sector #" + id,
              }
          )}
          onChange={(selected) =>
            change(
              "sectors",
              (selected || []).map((option) => option.value)
            )
          }
          placeholder="All sectors"
        />
      ),
    },
    ...[
      ["month", "Month", months],
      ["year", "Year", years],
      [
        "paymentMethod",
        "Payment method",
        [
          { value: "Bank", label: "Bank" },
          { value: "Cash", label: "Cash" },
        ],
      ],
    ].map(([key, label, options]) => ({
      key,
      label,
      type: "select",
      options,
      value: filters[key],
      onChange: (input) => change(key, input),
      placeholder:
        key === "paymentMethod"
          ? "All payment methods"
          : "All " + label.toLowerCase() + "s",
    })),
  ];
  const csv = rows.map((row) =>
    Object.fromEntries(
      bankFields.map((field) => [field.label, field.value(row)])
    )
  );
  const search = () => {
    if (Boolean(filters.month) !== Boolean(filters.year)) {
      model.setError("Select both month and year, or leave both empty.");
      return;
    }
    model.setError("");
    setQuery({ ...filters, sectors: [...filters.sectors] });
  };
  const reset = () => {
    const next = { sectors: [], month: "", year: "", paymentMethod: "" };
    setFilters(next);
    setQuery(next);
    model.setError("");
  };
  return (
    <>
      <GlobalFilters
        title="Find bank payroll summaries"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={retry}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.payroll.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((value) => !value)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {model.choiceError && (
        <div className="employee-error" role="alert">
          {model.choiceError}
          <button type="button" onClick={retryChoices}>
            Retry sectors
          </button>
        </div>
      )}
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button type="button" disabled={loading} onClick={retry}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
