import { useEffect, useMemo, useState } from "react";
import PayrollService from "@/services/PayrollService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { defaults, summaryRows, summaryTotals } from "../payrollSummaryFields";

// Summary screen-এর filter, lookup choices ও grouped payroll data পরিচালনা করে।
export default function usePayrollSummaryData(initialFilters) {
  const [filters, setFilters] = useState(() => initialFilters || defaults());
  const [query, setQuery] = useState(() => initialFilters || defaults());
  const [rows, setRows] = useState([]),
    [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0),
    [retry, setRetry] = useState(0);
  // Sector options load করে active flag দিয়ে unmount-এর পর state update আটকায়।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((data) => {
        if (!active) return;
        setSectors(
          (data || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load sectors.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Applied filter অনুযায়ী grouped summary আনতে আগের request abort করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new PayrollService()
      .getPayrollSummaryGrouped(query.sector, query.month, query.year, {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setRows(summaryRows(data || []));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load payroll summaries. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);
  const totals = useMemo(() => summaryTotals(rows), [rows]);
  return {
    filters,
    setFilters,
    query,
    setQuery,
    rows,
    sectors,
    loading,
    error,
    setError,
    choiceError,
    retryChoices: () => setChoiceRetry((value) => value + 1),
    retry: () => setRetry((value) => value + 1),
    totals,
  };
}
