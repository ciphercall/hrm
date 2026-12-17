import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { employeeLabel, person, statusOptions } from "../punishmentFields";

// Active filters-কে employee label-সহ print summary data-তে রূপান্তর করে।
export const punishmentPrintSections = (query, employees) => {
  const labels = {
    employee: "Employee",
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
          ? employees.find((option) => option.value === value)?.label || value
          : value,
    }));
  return fields.length ? [{ title: "Applied filters", fields }] : [];
};

// Employee/status/date filters, CSV, print এবং errors দেখায়।
export default function PunishmentControls({ model, print, setPrint }) {
  const {
    filters,
    setFilters,
    query,
    setQuery,
    employees,
    rows,
    loading,
    refresh,
    choiceError,
    retryChoices,
    error,
    setError,
  } = model;
  const fields = [
    ["employee", "Employee", "select"],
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
          : undefined,
    placeholder:
      key === "status"
        ? "All statuses"
        : key === "employee"
          ? "All employees"
          : undefined,
    value: filters[key],
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  const csv = rows.map((row) => ({
    Employee: employeeLabel(row),
    Date: row.date,
    Type: row.punishmentType,
    Amount: row.punishmentAmount,
    Offense: row.offense,
    Status: row.status,
    "Created by": person(row.crBy),
    "Approved by": person(row.appBy),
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
    const next = { employee: "", status: "", start: "", end: "" };
    setFilters(next);
    setQuery(next);
    setError("");
  };
  return (
    <>
      <GlobalFilters
        title="Find punishments"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.punishment.print]}>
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
            Retry employees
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
