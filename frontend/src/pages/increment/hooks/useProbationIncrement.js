import { useCallback, useMemo, useState } from "react";
import { defaults, durations, money, pdfColumns } from "../probationFields";
import createProbationColumns from "../components/ProbationColumns";
import useProbationChoices from "./useProbationChoices";
import useProbationRows from "./useProbationRows";
import useProbationProposals from "./useProbationProposals";

// Probation report-এর query, sector lookup, proposal state ও printable data একত্র করে।
export default function useProbationIncrement({
  initialPrint = false,
  initialRows,
  initialMeta,
  initialTotal,
}) {
  const [form, setForm] = useState(defaults);
  const [query, setQuery] = useState(null);
  const [choiceRetry, setChoiceRetry] = useState(0);
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(100);
  const [print, setPrint] = useState(initialPrint);
  const { sectors, choiceError } = useProbationChoices(choiceRetry, setForm);
  const data = useProbationRows({
    query,
    page,
    limit,
    retry,
    setPage,
    initialRows,
    initialMeta,
    initialTotal,
  });
  const proposal = useProbationProposals(data.rows);
  const refresh = useCallback(() => setRetry((current) => current + 1), []);
  const fields = [
    {
      key: "sector",
      label: "Sector",
      type: "select",
      options: sectors,
      placeholder: "Select sector",
    },
    {
      key: "duration",
      label: "Service duration",
      type: "select",
      options: durations,
      placeholder: "Select duration",
    },
    { key: "lastCount", label: "Last count date", type: "date" },
  ].map((field) => ({
    ...field,
    value: form[field.key],
    onChange: (input) =>
      setForm((current) => ({ ...current, [field.key]: input })),
  }));

  // Required filters validate করে query শুরু করে এবং pagination প্রথম পাতায় ফেরায়।
  function search() {
    if (!form.sector || !form.duration || !form.lastCount) {
      data.setError("Select a sector, service duration and last count date.");
      return;
    }
    setPage(1);
    setQuery({
      ...form,
      sectorName:
        sectors.find((row) => row.value === form.sector)?.label || form.sector,
    });
  }

  const columns = useMemo(
    () =>
      createProbationColumns({
        change: proposal.change,
        inputs: proposal.inputs,
        loading: data.loading,
      }),
    [proposal.change, proposal.inputs, data.loading]
  );
  const summarySections = [
    {
      title: "Eligibility filters",
      fields: [
        { label: "Sector", value: data.meta?.sectorName || "—" },
        {
          label: "Duration",
          value: `${data.meta?.duration || query?.duration || "—"} months`,
        },
        { label: "Last count date", value: data.meta?.lastCount || "—" },
        { label: "Employee status", value: "Approved" },
      ],
    },
    {
      title: "Displayed page totals",
      fields: [
        { label: "Joining salary", value: money(proposal.sum.joining) },
        { label: "Increment proposals", value: money(proposal.sum.proposal) },
        { label: "New salary", value: money(proposal.sum.salary) },
        {
          label: "Scope",
          value: `Page ${data.pagination.page} · ${proposal.visible.length} of ${data.pagination.total} employees`,
        },
      ],
    },
  ];
  const csv = useMemo(
    () =>
      proposal.visible.map((row) =>
        Object.fromEntries(
          pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ])
        )
      ),
    [proposal.visible]
  );

  return {
    form,
    setForm,
    query,
    setQuery,
    sectors,
    choiceError,
    setChoiceRetry,
    refresh,
    search,
    fields,
    columns,
    summarySections,
    csv,
    print,
    setPrint,
    page,
    setPage,
    limit,
    setLimit,
    ...data,
    ...proposal,
  };
}
