import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import AssessmentReportService from "@/services/AssessmentReportService";
import SectorService from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import {
  value,
  money,
  numeric,
  statuses,
  dateLabel,
} from "../bazar/bazarFields";
import { defaults, validate, monthlyScores, billInfo } from "./reportFields";

// Report-এর filter, API data ও PDF/table প্রস্তুতির state এক জায়গায় রাখে।
export default function useKPIQuestionWiseReport(reportType = "kpi") {
  const reportLabel = reportType === "performance" ? "Performance" : "KPI";
  const [draft, setDraft] = useState(defaults),
    [query, setQuery] = useState(null),
    [report, setReport] = useState(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [options, setOptions] = useState({
      sectors: [],
      departments: [],
      assessments: [],
    }),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(false),
    [printGroup, setPrintGroup] = useState(-1),
    [questions, setQuestions] = useState(new Set());
  const { user } = useSelector((s) => s.auth),
    auth = new AuthorizationService(user || null),
    gross = auth.canRender(
      [permissions.kAssessmentReport.gross],
      user?.permissions || []
    );
  useEffect(() => {
    let active = true;
    Promise.all([
      new SectorService().options(),
      new DepartmentService().getAll(),
      new KPIAssessmentService().getAll(),
    ])
      .then(([sec, dep, ass]) => {
        if (active) {
          setOptions({
            sectors: sec || [],
            departments: (dep || []).map((r) => ({
              value: r.id,
              label: r.name,
            })),
            assessments: (ass || []).filter(
              (r) =>
                String(r.assessmentFor || "")
                  .toLowerCase()
                  .startsWith("performance") ===
                (reportType === "performance")
            ),
          });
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
  }, [retry, reportType]);
  useEffect(() => {
    if (!query) return;
    const c = new AbortController();
    setLoading(true);
    setError("");
    new AssessmentReportService()
      .getQuestionWiseReport({ reportType, ...query }, { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted)
          setReport({
            ...data,
            data: Array.isArray(data?.data) ? data.data : [],
          });
      })
      .catch(() => {
        if (!c.signal.aborted)
          setError(
            "Unable to load " +
              reportLabel.toLowerCase() +
              " report. Please retry."
          );
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [query, retry, reportType]);
  const assessmentOptions = options.assessments
    .filter(
      (r) =>
        (!draft.sectorId || String(r.sector?.id) === String(draft.sectorId)) &&
        (!draft.departmentId ||
          String(r.department?.id) === String(draft.departmentId)) &&
        (!draft.assessmentFor ||
          String(r.assessmentFor || "").toLowerCase() ===
            draft.assessmentFor.toLowerCase()) &&
        (!draft.weeklyOrMonthly || r.weeklyOrMonthly === draft.weeklyOrMonthly)
    )
    .map((r) => ({ value: r.id, label: r.name + " · " + r.month }));
  const fields = [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: options.sectors,
    },
    {
      key: "departmentId",
      label: "Department",
      type: "select",
      options: options.departments,
    },
    {
      key: "assessmentFor",
      label: "Assessment for",
      type: "select",
      options: ["Officer", "Worker", "Supervisor"].map((role) => {
        const label =
          reportType === "performance" ? "Performance " + role : role;
        return { label, value: label };
      }),
    },
    {
      key: "weeklyOrMonthly",
      label: "Frequency",
      type: "select",
      options: ["Weekly", "Monthly"].map((label) => ({ label, value: label })),
    },
    {
      key: "assessmentId",
      label: "Assessment",
      type: "select",
      options: assessmentOptions,
    },
    { key: "month", label: "Month", type: "month" },
    { key: "status", label: "Status", type: "select", options: statuses },
    {
      key: "serviceBillMinPercentage",
      label: "Service bill minimum (%)",
      type: "number",
    },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((f) => ({
    ...f,
    value: draft[f.key],
    onChange: (v) =>
      setDraft((old) => ({
        ...old,
        [f.key]: v,
        ...([
          "sectorId",
          "departmentId",
          "assessmentFor",
          "weeklyOrMonthly",
        ].includes(f.key)
          ? { assessmentId: "" }
          : {}),
      })),
  }));
  function search() {
    const msg = validate(draft);
    if (msg) {
      setError(msg);
      return;
    }
    setQuery({
      ...draft,
      serviceBillMinPercentage:
        draft.serviceBillMinPercentage === ""
          ? 80
          : Number(draft.serviceBillMinPercentage),
    });
    setPrint(false);
    setPrintGroup(-1);
  }
  const groups = report?.data || [],
    scores = useMemo(() => monthlyScores(groups), [report]);
  function rowsFor(group) {
    return (group.employees || []).map((e, i) => ({
      ...e,
      id: i,
      _bill: billInfo(group, e, scores, query?.serviceBillMinPercentage ?? 80),
    }));
  }
  function pdfColumns(group) {
    const defs = [
      [
        "employee",
        "Employee",
        27,
        (r) => [
          value(r.employeeName) + " · " + value(r.employeeCode ?? r.employeeId),
        ],
      ],
      [
        "position",
        "Position",
        14,
        (r) => [value(r.designation?.name), value(r.department?.name)],
      ],
      ...(gross
        ? [["gross", "Gross salary", 8, (r) => [money(r.grossSalary)]]]
        : []),
      ["bill", "Service bill", 8, (r) => [money(r._bill.payable)]],
      ...(group.questions || []).map((q) => [
        q.key,
        q.key,
        4,
        (r) => [value(r.marks?.[q.key] ?? 0)],
      ]),
      ["obtained", "Obtained", 6, (r) => [value(r.obtainedMark ?? 0)]],
      ["total", "Total", 6, (r) => [value(r.totalMark ?? 0)]],
      ["score", "Score", 7, (r) => [numeric(r.percentage).toFixed(2) + "%"]],
      ["rank", "Rank", 5, (r) => [value(r.rank)]],
    ];
    return defs.map(([key, label, width, lines]) => ({
      key,
      label,
      width: width + "%",
      lines,
      fontSize: 8,
      paddingHorizontal: 3,
      paddingVertical: 4,
      singleLine: key === "employee",
    }));
  }
  function tableColumns(group) {
    return [
      {
        name: "Employee",
        width: "15%",
        cell: (r) => (
          <div>
            <strong>{value(r.employeeName)}</strong>
            <p>{value(r.employeeCode ?? r.employeeId)}</p>
          </div>
        ),
      },
      {
        name: "Position",
        width: "12%",
        cell: (r) => (
          <div>
            {value(r.designation?.name)}
            <p>{value(r.department?.name)}</p>
          </div>
        ),
      },
      ...(gross
        ? [
            {
              total: { "": "grossSalary" },
              name: "Gross salary",
              width: "7%",
              cell: (r) => money(r.grossSalary),
            },
          ]
        : []),
      {
        total: { Payable: "_bill.payable" },
        name: "Service bill",
        width: "7%",
        cell: (r) => (
          <span title={"Monthly score " + r._bill.percentage.toFixed(2) + "%"}>
            {money(r._bill.payable)}
          </span>
        ),
      },
      ...(group.questions || []).map((q) => ({
        total: true,
        name: q.key,
        width: "3%",
        selector: (r) => numeric(r.marks?.[q.key]),
        sortable: true,
      })),
      {
        total: true,
        name: "Obtained",
        width: "6%",
        selector: (r) => numeric(r.obtainedMark),
        sortable: true,
      },
      {
        total: true,
        name: "Total",
        width: "5%",
        selector: (r) => numeric(r.totalMark),
      },
      {
        name: "Score",
        width: "6%",
        selector: (r) => numeric(r.percentage),
        sortable: true,
        cell: (r) => numeric(r.percentage).toFixed(2) + "%",
      },
      {
        name: "Rank",
        width: "4%",
        selector: (r) => numeric(r.rank),
        sortable: true,
      },
    ];
  }
  const selected =
    printGroup === -1
      ? {
          assessment: { name: reportLabel + " Wise Report" },
          questions: [
            ...new Map(
              groups.flatMap((g) => g.questions || []).map((q) => [q.key, q])
            ).values(),
          ],
        }
      : groups[printGroup];
  const printRows =
    printGroup === -1
      ? groups.flatMap((g) =>
          rowsFor(g).map((r) => ({
            ...r,
            _assessment: g.assessment?.name,
            _date: g.date,
          }))
        )
      : selected
        ? rowsFor(selected)
        : [];
  const printColumns = selected
    ? [
        ...(printGroup === -1
          ? [
              {
                key: "assessment",
                label: "Assessment / Date",
                width: "18%",
                fontSize: 8,
                paddingHorizontal: 3,
                paddingVertical: 4,
                lines: (r) => [value(r._assessment), dateLabel(r._date)],
              },
            ]
          : []),
        ...pdfColumns(selected),
      ]
    : [];
  // View কম্পোনেন্টে দরকারি state এবং callback-গুলো একসাথে ফেরত দেয়।
  return {
    reportLabel,
    draft,
    setDraft,
    query,
    setQuery,
    report,
    setReport,
    loading,
    setLoading,
    error,
    setError,
    optionError,
    setOptionError,
    options,
    setOptions,
    retry,
    setRetry,
    print,
    setPrint,
    printGroup,
    setPrintGroup,
    questions,
    setQuestions,
    gross,
    assessmentOptions,
    fields,
    search,
    groups,
    scores,
    rowsFor,
    pdfColumns,
    tableColumns,
    selected,
    printRows,
    printColumns,
  };
}
