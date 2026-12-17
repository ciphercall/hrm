import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import ProvidentFundService from "@/services/ProvidentFundService";
import EmployeeService from "@/services/EmployeeService";
import {
  employeeName,
  statusOptions,
  filterDefaults,
  detailFields,
} from "./providentFundFields";
import { pdfColumns } from "./providentFundPdfColumns";
import ProvidentFundIndexControls from "./components/ProvidentFundIndexControls";
import ProvidentFundIndexResults from "./components/ProvidentFundIndexResults";
import useProvidentFundColumns from "./components/ProvidentFundIndexColumns";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./ProvidentFund.css";

// Index-এর filter values-কে GlobalFilters-এর input contract-এ রূপান্তর করে।
function createFields(filters, setFilters, employees) {
  return [
    ["employee", "Employee", "select", employees],
    ["amount", "Total base amount", "number"],
    ["status", "Status", "select", statusOptions],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder:
      type === "select" ? `All ${label.toLowerCase()}s` : "Enter amount",
    min: key === "end" ? filters.start : key === "amount" ? 0 : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
}

// Provident fund records, employee choices, filters, CSV ও print state পরিচালনা করে।
export default function ProvidentFundIndex({
  initialPrint = false,
  initialFilters,
}) {
  const [filters, setFilters] = useState(
    () => initialFilters || filterDefaults()
  );
  const [query, setQuery] = useState(() => initialFilters || filterDefaults());
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true);
  const [error, setError] = useState(""),
    [print, setPrint] = useState(initialPrint);
  const [retry, setRetry] = useState(0),
    [employees, setEmployees] = useState([]);
  const [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const refresh = useCallback(() => setRetry((current) => current + 1), []);

  // Employee dropdown-এর options load করে; failed request-কে retry করা যায়।
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpList()
      .then((items) => {
        if (!active) return;
        setEmployees(
          (items || []).map((row) => ({
            value: String(row.id),
            label: `${employeeName({ employee: row })} (${row.emp_id})`,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load employee choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // Search query বদলালে server থেকে নতুন result আনে এবং পুরোনো request বাতিল করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new ProvidentFundService()
      .getAll(
        query.employee,
        query.amount,
        query.status,
        query.start,
        query.end,
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load provident funds. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry, query]);

  const columns = useProvidentFundColumns(refresh);
  const fields = useMemo(
    () => createFields(filters, setFilters, employees),
    [filters, employees]
  );
  const csv = useMemo(
    () =>
      rows.map((row) =>
        Object.fromEntries([
          ...pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ]),
          ...detailFields.map((field) => [field.label, field.value(row)]),
        ])
      ),
    [rows]
  );
  const search = () => {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("From date must be before or equal to To date.");
      return;
    }
    setError("");
    setQuery({ ...filters });
  };
  const reset = () => {
    const next = filterDefaults();
    setFilters(next);
    setQuery(next);
    setError("");
  };

  return (
    <div className="circular-workspace employee-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>PROVIDENT FUND</h1>
          <p>Review fund contributions, balances, withdrawals and approvals.</p>
        </div>
        <Renderer permissions={[permissions.providentFund.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/provident-fund-withdraw"
          >
            <Icon icon="heroicons:plus" />
            Withdraw fund
          </Link>
        </Renderer>
      </header>
      <ProvidentFundIndexControls
        fields={fields}
        filters={filters}
        setFilters={setFilters}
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
      <ProvidentFundIndexResults
        print={print}
        rows={rows}
        columns={columns}
        loading={loading}
        query={query}
        pdfColumns={pdfColumns}
        detailFields={detailFields}
      />
    </div>
  );
}
