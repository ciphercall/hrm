import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import {
  employeeLabel,
  sectorName,
  person,
  types,
  statusOptions,
  detailFields,
} from "../terminationFields";

// Filter labels, applied values, CSV rows ও print button তৈরি করে।
export const terminationPrintSections = (query, employees, sectors) => {
  const labels = {
    employee: "Employee",
    sector: "Sector",
    type: "Termination type",
    status: "Status",
    start: "From date",
    end: "To date",
  };
  const fields = Object.entries(query)
    .filter(([, value]) => value)
    .map(([key, value]) => ({
      label: labels[key],
      value:
        key === "employee"
          ? employees.find((item) => item.value === value)?.label || value
          : key === "sector"
            ? sectors.find((item) => item.value === value)?.label || value
            : value,
    }));
  return fields.length ? [{ title: "Applied filters", fields }] : [];
};
// Termination search filters ও export actions দেখায়, date order যাচাই করে।
export default function TerminationControls({ model, print, setPrint }) {
  const {
    filters,
    setFilters,
    employees,
    sectors,
    rows,
    loading,
    setQuery,
    query,
    refresh,
    choiceError,
    retryChoices,
    error,
    setError,
  } = model;
  const fields = [
    ["employee", "Employee", "select"],
    ["sector", "Sector", "select"],
    ["type", "Termination type", "select"],
    ["status", "Status", "select"],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type]) => ({
    key,
    label,
    type,
    options:
      key === "status"
        ? statusOptions
        : key === "employee"
          ? employees
          : key === "sector"
            ? sectors
            : key === "type"
              ? types
              : undefined,
    placeholder:
      key === "status"
        ? "All statuses"
        : key === "employee"
          ? "All employees"
          : key === "sector"
            ? "All sectors"
            : "All types",
    value: filters[key],
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  const csv = rows.map((row) => ({
    Employee: employeeLabel(row),
    Sector: sectorName(row),
    Type: row.terminationType,
    "Notice date": row.noticeDate,
    "Termination date": row.terminationDate,
    Status: row.status,
    ...Object.fromEntries(
      detailFields.map((field) => [field.label, field.value(row)])
    ),
  }));
  const search = () => {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("To date must be on or after From date.");
      return;
    }
    setError("");
    setQuery({ ...filters });
  };
  const reset = () => {
    const next = {
      employee: "",
      sector: "",
      type: "",
      status: "",
      start: "",
      end: "",
    };
    setFilters(next);
    setQuery(next);
    setError("");
  };
  return (
    <>
      <GlobalFilters
        title="Find terminations"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.termination.print]}>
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
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button type="button" onClick={retryChoices}>
            Retry options
          </button>
        </div>
      )}
      {error && (
        <div className="employee-error" role="alert">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
