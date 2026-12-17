import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import AssessmentResultService from "@/services/AssessmentResultService";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import { Pdf } from "../bazar/BazarCommon";
import { normalizeReport, statuses } from "../bazar/bazarFields";
import { defaults, pdfColumns } from "./resultFields";
import createAssessmentResultColumns from "./components/AssessmentResultColumns";
import "../kpi-assessment/Assessment.css";
export default function AssessmentResultIndex({ initialPrint = false }) {
  const [params] = useSearchParams();
  const initial = () => ({
    ...defaults(),
    ...(initialPrint
      ? Object.fromEntries(
          [
            ["sectorId", "filterSector"],
            ["departmentId", "filterDepartment"],
            ["assessmentId", "filterAssessment"],
            ["status", "filterStatus"],
            ["startDate", "start"],
            ["endDate", "end"],
          ].map(([key, param]) => [key, params.get(param) || ""])
        )
      : {}),
  });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial);
  const [report, setReport] = useState({ data: [], total: 0 }),
    [options, setOptions] = useState({
      sectorId: [],
      departmentId: [],
      assessmentId: [],
    });
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState("");
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(50),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  const refresh = () => setRetry((n) => n + 1);
  // Filter dropdown-এর option list load করে; retry-তেও একই request আবার চলে।
  useEffect(() => {
    let active = true;
    Promise.all([
      new SectorService().getSecList(),
      new DepartmentService().getAll(),
      new KPIAssessmentService().getAll(),
    ])
      .then(([sec, dep, ass]) => {
        if (active) {
          setOptions(
            Object.fromEntries(
              [
                ["sectorId", sec],
                ["departmentId", dep],
                ["assessmentId", ass],
              ].map(([key, rows]) => [
                key,
                (rows || []).map((r) =>
                  key === "sectorId"
                    ? { label: sectorLabel(r), value: r.id, code: r.sectorCode }
                    : { label: r.name, value: r.id }
                ),
              ])
            )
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
  // Query, pagination বা retry বদলালে পুরোনো request বাতিল করে ফলাফল আনে।
  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError("");
    new AssessmentResultService()
      .getAllPaginated({ ...query, page, limit }, { signal: c.signal })
      .then((body) => {
        if (!c.signal.aborted) setReport(normalizeReport(body, page, limit));
      })
      .catch(() => {
        if (!c.signal.aborted)
          setError("Unable to load assessment results. Please retry.");
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [query, page, limit, retry]);
  const fields = [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: options.sectorId,
    },
    {
      key: "departmentId",
      label: "Department",
      type: "select",
      options: options.departmentId,
    },
    {
      key: "assessmentId",
      label: "Assessment",
      type: "select",
      options: options.assessmentId,
    },
    { key: "status", label: "Status", type: "select", options: statuses },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((f) => ({
    ...f,
    value: draft[f.key],
    onChange: (v) => setDraft((old) => ({ ...old, [f.key]: v })),
  }));
  function search(next) {
    // Date range ভুল হলে query না বদলে filter card-এ error দেখায়।
    if (next.startDate && next.endDate && next.startDate > next.endDate) {
      setError("From date cannot be after to date.");
      return;
    }
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
  }
  const rows = report.data;
  const columns = createAssessmentResultColumns(refresh);
  return (
    <div className="employee-list-page bazar-workspace assessment-page">
      <header className="employee-page-heading">
        <div>
          <h1>ASSESSMENT RESULTS</h1>
          <p>Review assessment periods, assessors and approval status.</p>
        </div>
        <Renderer permissions={[permissions.assessmentResult.create]}>
          <Link to="/asmnt-results-create" className="employee-button primary">
            + Add result
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find assessment results"
        columns={3}
        fields={fields}
        loading={loading}
        onSearch={() => search(draft)}
        onReset={() => {
          const next = defaults();
          setDraft(next);
          search(next);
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
            <Renderer permissions={[permissions.assessmentResult.print]}>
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
          title="Assessment Results"
          filename="assessment-results.pdf"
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
          title="Assessment Result Overview"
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
                <strong>{rows.length}</strong> Results on this page
              </span>
              <span>
                <strong>
                  {rows.filter((r) => r.status === "approved").length}
                </strong>{" "}
                Approved on this page
              </span>
            </>
          }
        />
      )}
    </div>
  );
}
