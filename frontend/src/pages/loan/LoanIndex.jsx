import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LoanService from "@/services/LoanService";
import EmployeeService from "@/services/EmployeeService";
import { Pdf } from "../bazar/BazarCommon";
import {
  normalizeReport,
  money,
  numeric,
  value,
  person,
  dateLabel,
} from "../bazar/bazarFields";
import {
  defaults,
  types,
  statuses,
  pdfColumns,
  employeeName,
} from "./loanFields";
import "./Loan.css";
import { LoanStatus, LoanActions } from "./LoanCommon";

/** Reads the employee/type/status values passed from the related summary report. */
function initialFiltersFromUrl(searchParams, printRequested) {
  if (!printRequested) return defaults();

  return {
    ...defaults(),
    loanId: searchParams.get("loanId") || "",
    employeeId: searchParams.get("filterEmployee") || "",
    loanType: searchParams.get("filterLoanType") || "",
    status: (searchParams.get("filterStatus") || "").toLowerCase(),
    startDate: searchParams.get("start") || "",
    endDate: searchParams.get("end") || "",
  };
}

/** Keeps the loan title and add action together as a reusable page component. */
function LoanPageHeader() {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>LOANS</h1>
        <p>Review loans, installments and approvals.</p>
      </div>
      <Renderer permissions={[permissions.loan.create]}>
        <Link className="employee-button primary" to="/loan-create">
          + Add loan
        </Link>
      </Renderer>
    </header>
  );
}

/** Creates export rows from the same column definitions used by the PDF report. */
function loanExportRows(rows) {
  return rows.map((row) =>
    Object.fromEntries(
      pdfColumns.map((column) => [column.label, column.lines(row).join(" · ")])
    )
  );
}

/** Builds the loan search controls and keeps report actions beside the filters. */
function LoanSearchPanel({
  draft,
  setDraft,
  employees,
  loading,
  rows,
  onSearch,
  onReset,
  onRefresh,
  print,
  setPrint,
}) {
  const fields = [
    { key: "loanId", label: "Loan ID" },
    {
      key: "employeeId",
      label: "Employee",
      type: "select",
      options: employees,
    },
    { key: "loanType", label: "Transaction type", type: "select", options: types },
    { key: "status", label: "Status", type: "select", options: statuses },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));

  return (
    <GlobalFilters
      title="Find loans"
      columns={3}
      fields={fields}
      loading={loading}
      onSearch={onSearch}
      onReset={onReset}
      onRefresh={onRefresh}
      actions={
        <>
          <ExportCSV data={loanExportRows(rows)} />
          <Renderer permissions={[permissions.loan.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              disabled={loading}
              onClick={() => setPrint((current) => !current)}
            >
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}

/** Renders one loan row with its status, approval information, notes, and action menu. */
function loanTableColumns(onRefresh) {
  return [
    {
      name: "Loan / Date",
      sortable: true,
      selector: (row) => row.loanAddDate,
      cell: (row) => (
        <div>
          <strong>{value(row.loanId || row.id)}</strong>
          <p>{dateLabel(row.loanAddDate)}</p>
          <p>Deadline {dateLabel(row.deadlineDate)}</p>
        </div>
      ),
    },
    {
      name: "Employee",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div>
          <strong>{employeeName(row)}</strong>
          <p>{row.employee?.emp_id}</p>
        </div>
      ),
    },
    {
      total: { Amount: "amount" },
      name: "Type / Amount",
      sortable: true,
      selector: (row) => numeric(row.amount),
      cell: (row) => (
        <div>
          <strong>{money(row.amount)}</strong>
          <p>{value(row.loanType)}</p>
          <p>Interest {value(row.interestPercentage)}%</p>
        </div>
      ),
    },
    {
      total: { Count: "installmentCount", Amount: "installmentAmount" },
      name: "Installments",
      cell: (row) => (
        <div>
          <strong>
            {value(row.installmentCount)} × {money(row.installmentAmount)}
          </strong>
          <p>{value(row.installmentType)}</p>
        </div>
      ),
    },
    {
      name: "Status / Approval",
      cell: (row) => (
        <div>
          <LoanStatus details={row} onSuccess={onRefresh} />
          <p>Created by {person(row.crBy)}</p>
          <p>Approved by {person(row.appBy)}</p>
          <p>Approved {dateLabel(row.loanApproveDate)}</p>
        </div>
      ),
    },
    {
      name: "Note",
      cell: (row) => <span className="loan-note">{value(row.note)}</span>,
    },
    {
      name: "Actions",
      width: "100px",
      cell: (row) => <LoanActions row={row} onSuccess={onRefresh} />,
    },
  ];
}

/** Displays server pagination only when the service reports a paginated response. */
function LoanOverviewTable({
  report,
  query,
  loading,
  onRefresh,
  page,
  setPage,
  setLimit,
}) {
  const columns = loanTableColumns(onRefresh);
  const rows = report.data;
  const serverPagination = report.server
    ? {
        currentPage: page,
        rowsPerPage: report.perPage,
        totalRows: report.total,
        onPageChange: setPage,
        onRowsPerPageChange: (size) => {
          setLimit(size);
          setPage(1);
        },
        rowsPerPageOptions: [30, 50, 100],
      }
    : {};

  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(query)}
      title="Loan Overview"
      data={rows}
      columns={columns}
      loading={loading}
      {...serverPagination}
      getRowLabel={(row) => row.loanId || `Deposit #${row.id}`}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Loans
          </span>
          <span>
            <strong>
              {money(rows.reduce((sum, row) => sum + numeric(row.amount), 0))}
            </strong>{" "}
            Amount on this page
          </span>
        </>
      }
    />
  );
}

/** Owns query state, async requests, and the existing table/print view switch. */
export default function LoanIndex({ initialPrint = false }) {
  const [searchParams] = useSearchParams();
  const [draft, setDraft] = useState(() =>
    initialFiltersFromUrl(searchParams, initialPrint)
  );
  const [query, setQuery] = useState(() =>
    initialFiltersFromUrl(searchParams, initialPrint)
  );
  const [report, setReport] = useState({ data: [], total: 0 });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [optionError, setOptionError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [retry, setRetry] = useState(0);
  const [print, setPrint] = useState(initialPrint);

  // Re-run both employee choices and report requests after a manual refresh.
  const refresh = () => setRetry((count) => count + 1);

  // Fetch employee names for the filter without blocking the report itself.
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpList()
      .then((employeeRows) => {
        if (active) {
          setEmployees(
            (employeeRows || []).map((row) => ({
              label: `${employeeName({ employee: row })} (${row.emp_id})`,
              value: row.id,
            }))
          );
          setOptionError("");
        }
      })
      .catch(() => {
        if (active) setOptionError("Unable to load employees. Please retry.");
      });

    return () => {
      active = false;
    };
  }, [retry]);

  // Abort stale page requests when filters, pagination, or the retry key changes.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const request = {
      ...query,
      status: query.status
        ? query.status.charAt(0).toUpperCase() + query.status.slice(1)
        : "",
      page,
      limit,
    };

    new LoanService()
      .getAllPaginated(request, { signal: controller.signal })
      .then((body) => {
        if (!controller.signal.aborted)
          setReport(normalizeReport(body, page, limit));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load loans. Existing records are retained.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query, page, limit, retry]);

  // Validate the date range before committing filters or resetting pagination.
  function search(nextFilters) {
    if (
      nextFilters.startDate &&
      nextFilters.endDate &&
      nextFilters.startDate > nextFilters.endDate
    ) {
      setError("From date must be before the to date.");
      return;
    }
    setQuery({ ...nextFilters });
    setPage(1);
    setPrint(false);
  }

  const filterLabels = {
    loanId: "Loan ID",
    employeeId: "Employee",
    loanType: "Transaction type",
    status: "Status",
    startDate: "From date",
    endDate: "To date",
  };
  const filterOptions = {
    employeeId: employees,
    loanType: types,
    status: statuses,
  };
  const appliedFilterSummary = [
    {
      label: "Scope",
      value: report.server ? "Displayed page" : "Filtered records",
    },
    ...Object.entries(query)
      .filter(([, filterValue]) => filterValue)
      .map(([key, filterValue]) => ({
        label: filterLabels[key],
        value:
          filterOptions[key]?.find(
            (option) => String(option.value) === String(filterValue)
          )?.label || filterValue,
      })),
  ];

  return (
    <div className="employee-list-page bazar-workspace deposit-page">
      <LoanPageHeader />
      <LoanSearchPanel
        draft={draft}
        setDraft={setDraft}
        employees={employees}
        loading={loading}
        rows={report.data}
        onSearch={() => search(draft)}
        onReset={() => {
          const cleanFilters = defaults();
          setDraft(cleanFilters);
          search(cleanFilters);
        }}
        onRefresh={refresh}
        print={print}
        setPrint={setPrint}
      />
      {(error || optionError) && (
        <div role="alert" className="employee-error">
          {error || optionError}
          <button onClick={refresh}>Retry</button>
        </div>
      )}
      {print ? (
        <Renderer permissions={[permissions.loan.print]}>
          <Pdf
            title="Loan Report"
            filename="loans.pdf"
            data={report.data}
            totalRows={report.total}
            columns={pdfColumns}
            summarySections={[
              { title: "Applied filters", fields: appliedFilterSummary },
            ]}
          />
        </Renderer>
      ) : (
        <LoanOverviewTable
          report={report}
          query={query}
          loading={loading}
          onRefresh={refresh}
          page={page}
          setPage={setPage}
          setLimit={setLimit}
        />
      )}
    </div>
  );
}
