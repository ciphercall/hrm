import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import DepartmentService from "@/services/DepartmentService";
import { Pdf, Actions } from "../bazar/BazarCommon";
import { normalizeReport } from "../bazar/bazarFields";
import {
  defaults,
  audiences,
  frequencies,
  statuses,
  departmentName,
  sectorName,
  queryParams,
  pdfColumns,
} from "./assessmentFields";
import "./Assessment.css";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import { months, years } from "../bazar/mealCostFields";
export default function KPIAssessmentIndex({ initialPrint = false }) {
  const [params] = useSearchParams(),
    initial = () => ({
      ...defaults(),
      ...(initialPrint
        ? Object.fromEntries(
            Object.keys(defaults()).map((k) => [
              k,
              k === "month"
                ? (params.get("month") || "").slice(5, 7)
                : k === "year"
                  ? (params.get("month") || "").slice(0, 4)
                  : params.get(k) || "",
            ])
          )
        : {}),
    });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [report, setReport] = useState({ data: [], total: 0 }),
    [departments, setDepartments] = useState([]),
    [sectors, setSectors] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [retry, setRetry] = useState(0),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(50),
    [print, setPrint] = useState(initialPrint);
  const refresh = () => setRetry((n) => n + 1);
  useEffect(() => {
    let active = true;
    Promise.all([
      new DepartmentService().getAll(),
      new SectorService().getSecList(),
    ])
      .then(([dep, sec]) => {
        if (active) {
          setDepartments(
            (dep || []).map((r) => ({ label: r.name, value: r.id }))
          );
          setSectors(
            (sec || []).map((r) => ({
              label: sectorLabel(r),
              value: r.id,
              code: r.sectorCode,
            }))
          );
          setOptionError("");
        }
      })
      .catch(() => {
        if (active)
          setOptionError("Unable to load filter choices. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError("");
    new KPIAssessmentService()
      .getAllPaginated(
        { ...queryParams(query), page, limit },
        { signal: c.signal }
      )
      .then((body) => {
        if (!c.signal.aborted) setReport(normalizeReport(body, page, limit));
      })
      .catch(() => {
        if (!c.signal.aborted)
          setError("Unable to load questions. Previous records are retained.");
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [query, page, limit, retry]);
  const fields = [
    { key: "name", label: "Assessment name" },
    { key: "sectorId", label: "Sector", type: "select", options: sectors },
    {
      key: "departmentId",
      label: "Department",
      type: "select",
      options: departments,
    },
    {
      key: "assessmentFor",
      label: "Assessment for",
      type: "select",
      options: audiences,
    },
    {
      key: "weeklyOrMonthly",
      label: "Frequency",
      type: "select",
      options: frequencies,
    },
    { key: "month", label: "Month", type: "select", options: months },
    { key: "year", label: "Year", type: "select", options: years },
    { key: "status", label: "Status", type: "select", options: statuses },
    { key: "totalMark", label: "Total marks", type: "number" },
  ].map((f) => ({
    ...f,
    value: draft[f.key],
    onChange: (v) => setDraft((old) => ({ ...old, [f.key]: v })),
  }));
  function search(next) {
    if (!!next.year !== !!next.month) {
      setError("Choose both month and year to filter by period.");
      return;
    }
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
  }
  const rows = report.data,
    columns = [
      {
        name: "Assessment",
        sortable: true,
        selector: (r) => r.name,
        cell: (r) => (
          <div>
            <strong>{r.name}</strong>
            <p>#{r.id}</p>
          </div>
        ),
      },
      {
        name: "Sector / Department",
        cell: (r) => (
          <div>
            <strong>{sectorName(r)}</strong>
            <p>{departmentName(r)}</p>
          </div>
        ),
      },
      {
        name: "Period",
        sortable: true,
        selector: (r) => r.month,
        cell: (r) => (
          <div>
            <strong>{r.month}</strong>
            <p>{r.weeklyOrMonthly}</p>
          </div>
        ),
      },
      {
        total: { Marks: "totalMark" },
        name: "Audience / Marks",
        cell: (r) => (
          <div>
            <strong>{r.assessmentFor}</strong>
            <p>{r.totalMark ?? "—"} marks</p>
          </div>
        ),
      },
      {
        name: "Status",
        cell: (r) => (
          <span
            className="global-table-status"
            data-status={String(r.status || "").trim().toLowerCase()}
          >
            <span className="btn">{r.status || "—"}</span>
          </span>
        ),
      },
      {
        name: "Actions",
        width: "100px",
        cell: (r) => (
          <Actions
            allowStatusUpdate={false}
            row={r}
            kind="assessment"
            service={KPIAssessmentService}
            view={"/kpi-assessments-details/" + r.id}
            edit={"/kpi-assessments-update/" + r.id}
            onSuccess={refresh}
          />
        ),
      },
    ];
  return (
    <div className="employee-list-page bazar-workspace assessment-page">
      <header className="employee-page-heading">
        <div>
          <h1>KPI ASSESSMENTS</h1>
          <p>Manage assessment periods, departments, audiences and marks.</p>
        </div>
        <Renderer permissions={[permissions.assessment.create]}>
          <Link
            to="/kpi-assessments-create"
            className="employee-button primary"
          >
            + Add assessment
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find KPI assessments"
        columns={4}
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
            <Renderer permissions={[permissions.assessment.print]}>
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
          <button type="button" onClick={refresh}>
            Retry
          </button>
        </div>
      )}
      {print ? (
        <Pdf
          title="KPI Assessments"
          filename="kpi-assessments.pdf"
          columns={pdfColumns}
          data={rows}
          totalRows={report.total}
          summarySections={[
            {
              title: "Applied filters",
              fields: fields
                .filter((f) => query[f.key])
                .map((f) => ({
                  label: f.label,
                  value:
                    f.options?.find(
                      (o) => String(o.value) === String(query[f.key])
                    )?.label || query[f.key],
                })),
            },
          ]}
        />
      ) : (
        <GlobalTable
          showColumnTotals
          key={JSON.stringify(query)}
          title="Assessment Overview"
          columns={columns}
          data={rows}
          loading={loading}
          {...(report.server
            ? {
                currentPage: page,
                rowsPerPage: report.perPage,
                totalRows: report.total,
                onPageChange: setPage,
                onRowsPerPageChange: (n) => {
                  setLimit(n);
                  setPage(1);
                },
              }
            : {})}
          summary={
            <>
              <span>
                <strong>{rows.length}</strong> Assessments on this page
              </span>
              <span>
                <strong>
                  {rows.reduce((s, r) => s + (Number(r.totalMark) || 0), 0)}
                </strong>{" "}
                Marks on this page
              </span>
            </>
          }
        />
      )}
    </div>
  );
}
