import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { employeeLabel, person, statusOptions } from "../bankFields";

// Applied filter values-কে print viewer-এর summary fields বানায়।
export const bankPrintSections = (query, employees) => {
  const labels = {
    employee: "Employee",
    bank: "Bank name",
    account: "Account number",
    status: "Status",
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

// Bank filters, CSV export ও permission-ভিত্তিক print toggle সরবরাহ করে।
export default function BankListControls({ model, print, setPrint }) {
  const {
    filters,
    setFilters,
    employees,
    rows,
    loading,
    query,
    setQuery,
    refresh,
    choiceError,
    retryChoices,
  } = model;
  const fields = [
    ["employee", "Employee", "select"],
    ["bank", "Bank name", "text"],
    ["account", "Account number", "text"],
    ["status", "Status", "select"],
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
          : "Search " + label.toLowerCase(),
    value: filters[key],
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  const csv = rows.map((row) => ({
    Employee: employeeLabel(row),
    Bank: row.bankName,
    Branch: row.bankBranch,
    "Account holder": row.accountHolder,
    "Account number": row.accountNo,
    "Routing number": row.routingNo,
    Status: row.status,
    Note: row.note,
    "Created by": person(row.crBy),
  }));
  return (
    <>
      <GlobalFilters
        title="Find bank accounts"
        fields={fields}
        loading={loading}
        onSearch={() => setQuery({ ...filters })}
        onReset={() => {
          const next = { employee: "", bank: "", account: "", status: "" };
          setFilters(next);
          setQuery(next);
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.bankList.print]}>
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
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}
