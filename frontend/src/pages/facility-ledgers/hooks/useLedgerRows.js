import { useEffect, useState } from "react";
import EmpFacLedgerService from "@/services/EmpFacLedgerService";

// Facility ledger filters অনুযায়ী records আনে এবং API error/retry state দেয়।
export default function useLedgerRows(query) {
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true);
  const [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  // Query পরিবর্তনে abortable ledger request চালায়।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new EmpFacLedgerService()
      .getAll(query.employee, query.start, query.end, {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load facility ledgers. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);
  return {
    rows,
    loading,
    error,
    setError,
    refresh: () => setRetry((n) => n + 1),
  };
}
