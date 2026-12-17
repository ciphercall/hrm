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
import KPIQuestionService from "@/services/KPIQuestionService";
import DepartmentService from "@/services/DepartmentService";
import { Pdf } from "../bazar/BazarCommon";
import { normalizeReport } from "../bazar/bazarFields";
import {
  defaults,
  types,
  audiences,
  departmentName,
  audienceLabels,
  pdfColumns,
} from "./questionFields";
import "./Questions.css";
function Actions({ row, onSuccess }) {
  const { user } = useSelector((s) => s.auth),
    auth = new AuthorizationService(user || null),
    can = (k) =>
      auth.canRender([permissions.kpiQuestion[k]], user?.permissions || []),
    [remove, setRemove] = useState(false);
  return (
    <>
      <TableActionMenu
        label={`Actions for question ${row.id}`}
        items={[
          {
            key: "read",
            label: "View",
            to: "/kpi-questions-details/" + row.id,
            icon: "heroicons:eye",
          },
          {
            key: "update",
            label: "Edit",
            to: "/kpi-questions-update/" + row.id,
            icon: "heroicons:pencil-square",
          },
          {
            key: "delete",
            label: "Delete",
            onClick: () => setRemove(true),
            danger: true,
            icon: "heroicons:trash",
          },
        ].filter((i) => can(i.key))}
      />
      {can("delete") && (
        <GlobalDeleteConfirmation
          id={row.id}
          name={`Question #${row.id}`}
          open={remove}
          setOpen={setRemove}
          hideTrigger
          onDelete={(id) => new KPIQuestionService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
export default function KPIQuestionIndex({ initialPrint = false }) {
  const [params] = useSearchParams(),
    initial = () => ({
      ...defaults(),
      ...(initialPrint
        ? Object.fromEntries(
            Object.keys(defaults()).map((k) => [k, params.get(k) || ""])
          )
        : {}),
    });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [report, setReport] = useState({ data: [], total: 0 }),
    [departments, setDepartments] = useState([]),
    [options, setOptions] = useState([]),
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
      new KPIQuestionService().getAll(),
    ])
      .then(([dep, questions]) => {
        if (active) {
          setDepartments(
            (dep || []).map((r) => ({ label: r.name, value: r.id }))
          );
          setOptions(
            (questions || []).map((r) => ({ label: r.question, value: r.id }))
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
    new KPIQuestionService()
      .getAllPaginated({ ...query, page, limit }, { signal: c.signal })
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
    {
      key: "department",
      label: "Department",
      type: "select",
      options: departments,
    },
    { key: "question", label: "Question", type: "select", options },
    {
      key: "kpiOrPerformanceQue",
      label: "Type",
      type: "select",
      options: types,
    },
    {
      key: "questionFor",
      label: "Question for",
      type: "select",
      options: audiences,
    },
  ].map((f) => ({
    ...f,
    value: draft[f.key],
    onChange: (v) => setDraft((old) => ({ ...old, [f.key]: v })),
  }));
  function search(next) {
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
  }
  const rows = report.data,
    columns = [
      { name: "ID", width: "64px", sortable: true, selector: (r) => r.id },
      { name: "Question", sortable: true, selector: (r) => r.question },
      { name: "Department", sortable: true, selector: departmentName },
      {
        total: { Marks: "perQueMark" },
        name: "Type / Marks",
        cell: (r) => (
          <div>
            <strong>{r.kpiOrPerformanceQue || "—"}</strong>
            <p>{r.perQueMark ?? "—"} marks</p>
          </div>
        ),
      },
      {
        name: "Question for",
        cell: (r) => (
          <div>
            {audienceLabels(r).map((a) => (
              <p key={a}>{a}</p>
            ))}
          </div>
        ),
      },
      {
        name: "Actions",
        width: "100px",
        cell: (r) => <Actions row={r} onSuccess={refresh} />,
      },
    ];
  return (
    <div className="employee-list-page bazar-workspace question-page">
      <header className="employee-page-heading">
        <div>
          <h1>KPI QUESTIONS</h1>
          <p>Manage KPI and performance questions, marks and audiences.</p>
        </div>
        <Renderer permissions={[permissions.kpiQuestion.create]}>
          <Link to="/kpi-questions-create" className="employee-button primary">
            + Add question
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find KPI questions"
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
            <Renderer permissions={[permissions.kpiQuestion.print]}>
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
          title="KPI Questions"
          filename="kpi-questions.pdf"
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
          title="Question Overview"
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
                <strong>{rows.length}</strong> Questions on this page
              </span>
              <span>
                <strong>
                  {rows.reduce((s, r) => s + (Number(r.perQueMark) || 0), 0)}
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
