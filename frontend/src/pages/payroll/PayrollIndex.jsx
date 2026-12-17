import React, { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import {
  employeeName,
  statusOptions,
  filterDefaults,
  payrollIndexDetailFields,
} from "./payrollFields";
import { pdfColumns } from "./payrollPdfColumns";
import usePayrollChoices from "./hooks/usePayrollChoices";
import usePayrollRows from "./hooks/usePayrollRows";
import usePayrollColumns from "./components/PayrollIndexColumns";
import PayrollIndexControls from "./components/PayrollIndexControls";
import PayrollIndexResults from "./components/PayrollIndexResults";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Payroll.css";

// Payroll filters-কে reusable filter component-এর field config-এ পরিণত করে।
function makeFields(filters, setFilters, employees, sectors) {
  return [
    ["employee", "Employee", "select", employees],
    ["sector", "Sector", "select", sectors],
    ["serviceBill", "Service bill", "number"],
    ["status", "Status", "select", statusOptions],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder:
      type === "select" ? `All ${label.toLowerCase()}s` : "Enter service bill",
    min: key === "serviceBill" ? 0 : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
}

// Payroll index-এর list/query, server pagination, print এবং export flow রাখে।
export default function PayrollIndex({ initialPrint = false, initialFilters }) {
  const [filters, setFilters] = useState(
    () => initialFilters || filterDefaults()
  );
  const [query, setQuery] = useState(() => initialFilters || filterDefaults());
  const [print, setPrint] = useState(initialPrint),
    [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50),
    [retry, setRetry] = useState(0),
    [choiceRetry, setChoiceRetry] = useState(0);
  const {
    employees,
    sectors,
    error: choiceError,
  } = usePayrollChoices(choiceRetry);
  const { rows, total, loading, error, setError } = usePayrollRows(
    query,
    page,
    setPage,
    limit,
    retry
  );
  const refresh = useCallback(() => setRetry((current) => current + 1), []);
  const columns = usePayrollColumns(refresh);
  const indexedRows = useMemo(
    () =>
      rows.map((row, index) => ({
        ...row,
        _sn: (page - 1) * limit + index + 1,
      })),
    [rows, page, limit]
  );
  const fields = useMemo(
    () => makeFields(filters, setFilters, employees, sectors),
    [filters, employees, sectors]
  );
  // Current server page-ի visible values থেকে export rows বানায়।
  const csv = useMemo(
    () =>
      indexedRows.map((row) =>
        Object.fromEntries([
          ...pdfColumns.map((column) => [
            column.label,
            column
              .lines(row)
              .map((line) =>
                line && typeof line === "object" && "value" in line
                  ? `${line.label}: ${line.value}`
                  : line
              )
              .join(" · "),
          ]),
          ...payrollIndexDetailFields.map((field) => [
            field.label,
            field.value(row),
          ]),
        ])
      ),
    [indexedRows]
  );
  // Search নতুন criteria প্রয়োগ করে প্রথম result page-এ ফেরে।
  function search() {
    setError("");
    setPage(1);
    setQuery({ ...filters });
  }
  function reset() {
    const next = filterDefaults();
    setFilters(next);
    setPage(1);
    setQuery(next);
    setError("");
  }

  return (
    <div className="circular-workspace employee-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>PAYROLL</h1>
          <p>Review employee earnings, deductions, payments and approvals.</p>
        </div>
        <Renderer permissions={[permissions.payroll.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/generate-payroll"
          >
            <Icon icon="heroicons:plus" />
            Generate payroll
          </Link>
        </Renderer>
      </header>
      <PayrollIndexControls
        fields={fields}
        loading={loading}
        search={search}
        reset={reset}
        refresh={refresh}
        csv={csv}
        print={print}
        setPrint={setPrint}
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
      <PayrollIndexResults
        print={print}
        rows={indexedRows}
        columns={columns}
        loading={loading}
        query={query}
        page={page}
        setPage={setPage}
        limit={limit}
        setLimit={setLimit}
        total={total}
        pdfColumns={pdfColumns}
      />
    </div>
  );
}
