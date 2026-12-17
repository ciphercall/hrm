import React from "react";
import ReactSelect from "react-select";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { employeeName, person, detailFields } from "../ledgerFields";

// Employee/date filters ও export/print controls পরিচালনা করে।
export default function LedgerControls({
  model,
  employees,
  choiceError,
  retryChoices,
  print,
  setPrint,
  refresh,
}) {
  const { filters, setFilters, query, setQuery, rows, loading, setError } =
    model;
  const fields = [
    {
      key: "employee",
      label: "Employee",
      render: ({ inputId }) => (
        <ReactSelect
          inputId={inputId}
          instanceId="ledger-employee"
          className="ledger-employee-select"
          classNamePrefix="ledger-employee"
          isClearable
          options={employees}
          value={
            filters.employee
              ? employees.find(
                  (option) => option.value === filters.employee
                ) || {
                  value: filters.employee,
                  label: "Employee #" + filters.employee,
                }
              : null
          }
          onChange={(option) =>
            setFilters((current) => ({
              ...current,
              employee: option?.value || "",
            }))
          }
          placeholder="All employees"
        />
      ),
    },
    ...["start", "end"].map((key) => ({
      key,
      label: key === "start" ? "From date" : "To date",
      type: "date",
      value: filters[key],
      onChange: (input) =>
        setFilters((current) => ({ ...current, [key]: input })),
    })),
  ];
  const sections = [
    {
      title: "Applied filters",
      fields: [
        {
          label: "Employee",
          value:
            employees.find((option) => option.value === query.employee)
              ?.label ||
            (query.employee ? "Employee #" + query.employee : "All employees"),
        },
        { label: "From date", value: query.start || "All dates" },
        { label: "To date", value: query.end || "All dates" },
      ],
    },
  ];
  const csv = rows.map((row) => ({
    "Ledger ID": row.id,
    Employee: employeeName(row),
    "Transfer ID": row.transferId,
    "Transfer date": row.transferDate,
    "Increment ID": row.incrementId,
    "Increment date": row.incrementDate,
    Status: row.status,
    "Created by": person(row.crBy),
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
    const next = { employee: "", start: "", end: "" };
    setFilters(next);
    setQuery(next);
    setError("");
  };
  return (
    <>
      <GlobalFilters
        title="Find facility ledgers"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.employeeFacility.print]}>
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
          <button type="button" onClick={retryChoices}>
            Retry employees
          </button>
        </div>
      )}
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button type="button" disabled={loading} onClick={refresh}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
