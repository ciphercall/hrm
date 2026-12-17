import ReactSelect from "react-select";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { Pdf, Section } from "../bazar/BazarCommon";
import { value, money, numeric, dateLabel } from "../bazar/bazarFields";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import useKPIQuestionWiseReport from "./useKPIQuestionWiseReport";
import "./WiseReport.css";

export default function KPIQuestionWiseReport({ reportType = "kpi" }) {
  // Hook report logic চালায়; এই component একই report controls ও ফলাফল দেখায়।
  const model = useKPIQuestionWiseReport(reportType);
  const {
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
  } = model;
  return (
    <div className="employee-list-page bazar-workspace wise-report">
      <header className="employee-page-heading">
        <div>
          <h1>{reportLabel.toUpperCase()} WISE REPORT</h1>
          <p>
            Review question scores, monthly performance, rankings and payable
            service bills.
          </p>
        </div>
      </header>
      <GlobalFilters
        title={"Find " + reportLabel.toLowerCase() + " assessment results"}
        columns={4}
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={() => {
          setDraft(defaults());
          setQuery(null);
          setReport(null);
          setPrint(false);
          setError("");
        }}
        onRefresh={() => setRetry((n) => n + 1)}
        actions={
          <>
            <ExportCSV
              data={groups.flatMap((g) =>
                rowsFor(g).map((r) =>
                  Object.fromEntries([
                    ["Assessment", g.assessment?.name],
                    ...pdfColumns(g).map((c) => [
                      c.label,
                      c.lines(r).join(" · "),
                    ]),
                  ])
                )
              )}
            />
            <button
              type="button"
              className="global-filters-link global-filters-print"
              disabled={loading || !groups.length}
              onClick={() => setPrint((v) => !v)}
            >
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </>
        }
      />
      {(error || optionError) && (
        <div role="alert" className="employee-error">
          {error || optionError}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}
      {loading && <p role="status">Loading KPI report…</p>}
      {!report && !loading && (
        <p className="wise-empty">
          Choose filters and Search to load the report.
        </p>
      )}
      {report && (
        <Section
          title="Report summary"
          fields={Object.entries(report.summary || {}).map(([k, v]) => [
            k.replace(/([A-Z])/g, " $1"),
            v,
          ])}
        />
      )}{" "}
      {print && selected ? (
        <>
          <div className="wise-print-select">
            <label htmlFor="wise-print-group">Assessment to print</label>
            <ReactSelect
              inputId="wise-print-group"
              className="react-select"
              classNamePrefix="select"
              options={[
                { value: -1, label: "All assessments" },
                ...groups.map((g, i) => ({
                  value: i,
                  label:
                    (g.assessment?.name || "Assessment") +
                    " · " +
                    dateLabel(g.date),
                })),
              ]}
              value={{
                value: printGroup,
                label:
                  printGroup === -1
                    ? "All assessments"
                    : (selected.assessment?.name || "Assessment") +
                      " · " +
                      dateLabel(selected.date),
              }}
              onChange={(o) => setPrintGroup(o?.value ?? -1)}
            />
          </div>
          <Pdf
            title={selected.assessment?.name || reportLabel + " Wise Report"}
            filename={reportType + "-wise-report.pdf"}
            data={printRows}
            columns={printColumns}
            summarySections={
              printGroup === -1
                ? [
                    {
                      title: "Applied filters",
                      fields: [
                        {
                          label: "Service bill minimum",
                          value: query?.serviceBillMinPercentage + "%",
                        },
                        { label: "From", value: query?.startDate || "—" },
                        { label: "To", value: query?.endDate || "—" },
                      ],
                    },
                  ]
                : [
                    {
                      title: "Assessment information",
                      inline: true,
                      fontSize: 8,
                      fields: [
                        { label: "Date", value: dateLabel(selected.date) },
                        {
                          label: "Sector",
                          value: sectorLabelOf(selected.sector),
                        },
                        {
                          label: "Department",
                          value: selected.department?.name,
                        },
                        { label: "Assessed by", value: selected.assessedBy },
                        {
                          label: "Service bill minimum",
                          value: query?.serviceBillMinPercentage + "%",
                        },
                      ],
                    },
                  ]
            }
          />
        </>
      ) : (
        groups.map((g, i) => {
          const rows = rowsFor(g);
          return (
            <section className="wise-group" key={g.resultId ?? i}>
              <Section
                title={g.assessment?.name || "Assessment"}
                fields={[
                  ["Date", dateLabel(g.date)],
                  ["Sector", sectorLabelOf(g.sector)],
                  ["Department", g.department?.name],
                  ["Audience", g.assessment?.assessmentFor],
                  ["Frequency", g.weeklyOrMonthly],
                  ["Assessed by", g.assessedBy],
                ]}
              />
              <GlobalTable
                showColumnTotals
                key={JSON.stringify(query) + "-" + i}
                title="Employee assessment results"
                data={rows}
                columns={tableColumns(g)}
                summary={
                  <>
                    <span>
                      <strong>{rows.length}</strong> Employees
                    </span>
                    <span>
                      <strong>
                        {money(rows.reduce((s, r) => s + r._bill.payable, 0))}
                      </strong>{" "}
                      Payable service bill
                    </span>
                    <span>
                      <strong>
                        {rows.filter((r) => r._bill.eligible).length}
                      </strong>{" "}
                      Eligible
                    </span>
                  </>
                }
              />
              <button
                type="button"
                className="employee-button"
                onClick={() =>
                  setQuestions((old) => {
                    const next = new Set(old);
                    next.has(i) ? next.delete(i) : next.add(i);
                    return next;
                  })
                }
              >
                {questions.has(i) ? "Hide questions" : "Question details"}
              </button>
              {questions.has(i) && (
                <GlobalTable
                  showColumnTotals
                  title="Question reference"
                  data={g.questionSummary || g.questions || []}
                  columns={[
                    {
                      name: "Question",
                      cell: (r) => (
                        <div>
                          <strong>{r.key}</strong>
                          <p>{r.question}</p>
                        </div>
                      ),
                    },
                    {
                      total: true,
                      name: "Full mark",
                      selector: (r) => r.fullMark ?? "—",
                    },
                    {
                      name: "Average mark",
                      selector: (r) => r.averageMark ?? "—",
                    },
                    {
                      name: "Average (%)",
                      cell: (r) =>
                        r.averagePercentage == null
                          ? "—"
                          : numeric(r.averagePercentage).toFixed(2) + "%",
                    },
                  ]}
                />
              )}
            </section>
          );
        })
      )}
      {report && !groups.length && !loading && (
        <p className="wise-empty">No report data found.</p>
      )}
    </div>
  );
}
