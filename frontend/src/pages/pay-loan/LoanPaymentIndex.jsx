import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LoanPaymentService from "@/services/LoanPaymentService";

import EmployeeService from "@/services/EmployeeService";

import { Pdf, Actions, StatusCell } from "../bazar/BazarCommon";
import {
  normalizeReport,
  money,
  numeric,
  value,
  person,
  sectorName,
  dateLabel,
} from "../bazar/bazarFields";
import {
  defaults,
  types,
  pdfColumns,
  employeeName,
} from "./paymentFields";
import "./Payment.css";
import LoanService from "@/services/LoanService";
import { statuses } from "../bazar/bazarFields";

export default function LoanPaymentIndex({ initialPrint = false }) {
  const [params] = useSearchParams();
  const initial = () => ({
    ...defaults(),
    ...(initialPrint
      ? {
          employeeId: params.get("filterEmployee") || "",
          loanId: params.get("filterLoan") || "",
          status: (params.get("filterStatus") || "").toLowerCase(),
          startDate: params.get("start") || "",
          endDate: params.get("end") || "",
        }
      : {}),
  });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [report, setReport] = useState({ data: [], total: 0 }),
    [loans, setLoans] = useState([]),
    [departments, setDepartments] = useState([]),
    [employees, setEmployees] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(50),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  const refresh = () => setRetry((n) => n + 1);
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpList()
      .then((emp) => {
        if (active) {
          setEmployees(
            (emp || []).map((r) => ({
              label: employeeName({ employee: r }) + " (" + r.emp_id + ")",
              value: r.id,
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
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new LoanPaymentService()
      .getAllPaginated(
        {
          ...query,
          status: query.status
            ? query.status.charAt(0).toUpperCase() + query.status.slice(1)
            : "",
          page,
          limit,
        },
        { signal: controller.signal }
      )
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
  useEffect(() => {
    let active = true;
    setLoans([]);
    if (draft.employeeId)
      new LoanService()
        .getLoansWithEmployeeId(draft.employeeId)
        .then((list) => {
          if (active)
            setLoans(
              (list || []).map((r) => ({
                value: r.id,
                label: `${r.loanId} · ${r.loanType}`,
              }))
            );
        })
        .catch(() => {
          if (active) setOptionError("Unable to load employee loans.");
        });
    return () => {
      active = false;
    };
  }, [draft.employeeId]);
  const fields = [
    {
      key: "employeeId",
      label: "Employee",
      type: "select",
      options: employees,
    },
    { key: "loanId", label: "Loan", type: "select", options: loans },
    { key: "status", label: "Status", type: "select", options: statuses },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((f) => ({
    ...f,
    value: draft[f.key],
    onChange: (v) =>
      setDraft((old) => ({
        ...old,
        [f.key]: v,
        ...(f.key === "employeeId" ? { loanId: "" } : {}),
      })),
  }));
  const rows = report.data;
  const columns = [
    {
      name: "Payment / Date",
      width: "12%",
      sortable: true,
      selector: (r) => r.date,
      cell: (r) => (
        <div>
          <strong>#{r.id}</strong>
          <p>{dateLabel(r.date)}</p>
        </div>
      ),
    },
    {
      name: "Employee",
      width: "18%",
      sortable: true,
      selector: employeeName,
      cell: (r) => (
        <div>
          <strong>{employeeName(r)}</strong>
          <p>{r.employee?.emp_id}</p>
        </div>
      ),
    },
    {
      name: "Loan",
      width: "17%",
      cell: (r) => (
        <div>
          <strong>{value(r.loan?.loanId)}</strong>
          <p>{value(r.loan?.loanType)}</p>
        </div>
      ),
    },
    {
      name: "Loan amount",
      width: "12%",
      selector: (r) => numeric(r.loan?.amount),
      cell: (r) => money(r.loan?.amount),
    },
    {
      total: true,
      name: "Amount / Method",
      width: "14%",
      sortable: true,
      selector: (r) => numeric(r.amount),
      cell: (r) => (
        <div>
          <strong>{money(r.amount)}</strong>
          <p>{value(r.paymentMethod)}</p>
        </div>
      ),
    },
    {
      name: "Status / Approval",
      width: "19%",
      cell: (r) => (
        <div>
          <StatusCell
            kind="loanPayment"
            service={LoanPaymentService}
            details={r}
            onSuccess={refresh}
          />
          <p>By {person(r.crBy)}</p>
          <p>Approved by {person(r.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "8%",
      cell: (r) => (
        <Actions
          row={r}
          kind="loanPayment"
          service={LoanPaymentService}
          view={"/payloan-details/" + r.id}
          edit={"/payloan-update/" + r.id}
          onSuccess={refresh}
        />
      ),
    },
  ];
  function search(next) {
    if (next.startDate && next.endDate && next.startDate > next.endDate) {
      setError("From date must be before the to date.");
      return;
    }
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
  }
  return (
    <div className="employee-list-page bazar-workspace deposit-page loan-payment-index">
      <header className="employee-page-heading">
        <div>
          <h1>LOAN PAYMENTS</h1>
          <p>Review employee loan payments and approvals.</p>
        </div>
        <Renderer permissions={[permissions.loanPayment.create]}>
          <Link className="employee-button primary" to="/payloan-create">
            + Add payment
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find loan payments"
        columns={3}
        fields={fields}
        loading={loading}
        onSearch={() => search(draft)}
        onReset={() => {
          setDraft(defaults());
          search(defaults());
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV
              data={rows.map((r) =>
                Object.fromEntries(
                  pdfColumns.map((c) => [c.label, c.lines(r).join(" · ")])
                )
              )}
            />
            <Renderer permissions={[permissions.loanPayment.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                disabled={loading}
                onClick={() => setPrint((v) => !v)}
              >
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {(error || optionError) && (
        <div role="alert" className="employee-error">
          {error || optionError}
          <button onClick={refresh}>Retry</button>
        </div>
      )}
      {print ? (
        <Renderer permissions={[permissions.loanPayment.print]}>
          <Pdf
            title="Loan Payment Report"
            filename="loan-payments.pdf"
            data={rows}
            totalRows={report.total}
            columns={pdfColumns}
            summarySections={[
              {
                title: "Applied filters",
                fields: [
                  {
                    label: "Scope",
                    value: report.server
                      ? "Displayed page"
                      : "Filtered records",
                  },
                  ...fields
                    .filter((f) => query[f.key])
                    .map((f) => ({
                      label: f.label,
                      value:
                        f.options?.find(
                          (o) => String(o.value) === String(query[f.key])
                        )?.label || query[f.key],
                    })),
                ],
              },
            ]}
          />
        </Renderer>
      ) : (
        <GlobalTable
          showColumnTotals
          key={JSON.stringify(query)}
          title="Loan Payment Overview"
          data={rows}
          columns={columns}
          loading={loading}
          {...(report.server
            ? {
                currentPage: page,
                rowsPerPage: report.perPage,
                totalRows: report.total,
                onPageChange: setPage,
                onRowsPerPageChange: (v) => {
                  setLimit(v);
                  setPage(1);
                },
                rowsPerPageOptions: [30, 50, 100],
              }
            : {})}
          getRowLabel={(r) => r.loanId || `Payment #${r.id}`}
          summary={
            <>
              <span>
                <strong>{rows.length}</strong> Payments
              </span>
              <span>
                <strong>
                  {money(rows.reduce((sum, r) => sum + numeric(r.amount), 0))}
                </strong>{" "}
                Amount on this page
              </span>
            </>
          }
        />
      )}
    </div>
  );
}
