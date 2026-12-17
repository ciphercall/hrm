import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import CandidateService from "@/services/CandidateService";
import CircularService from "@/services/CircularService";
import { statusOptions } from "../candidateFields";

const defaults = () => ({
  code: "",
  name: "",
  phone: "",
  circular: "",
  status: "",
});

// Candidate data, URL-seeded print filters, lookup choices, and pagination fetch করে।
export default function useCandidateIndex(initialPrint) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState(() =>
    initialPrint
      ? {
          code: params.get("candidateCode") || "",
          name: params.get("filterFirstName") || "",
          phone: params.get("filterPhone") || "",
          circular: params.get("circular") || "",
          status: params.get("filterStatus") || "",
        }
      : defaults()
  );
  const [query, setQuery] = useState(() => ({
    filters: { ...filters },
    page: 1,
    limit: 50,
  }));
  const [rows, setRows] = useState([]),
    [total, setTotal] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [circulars, setCirculars] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  // Confirmed status immediately reflect করে এবং list fetch আবার চালায়।
  const refresh = useCallback((updated) => {
    if (updated?.id != null && updated.status)
      setRows((current) =>
        current.map((row) =>
          String(row.id) === String(updated.id)
            ? { ...row, status: updated.status }
            : row
        )
      );
    setRetry((current) => current + 1);
  }, []);
  // Circular lookup load করে failure হলে independent retry দেয়।
  useEffect(() => {
    let active = true;
    new CircularService()
      .options()
      .then((data) => {
        if (active) {
          setCirculars(data || []);
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load circular choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Current query page fetch, total normalize, and stale out-of-range page correction করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const f = query.filters;
    new CandidateService()
      .getAll(
        f.code,
        f.circular,
        f.name,
        f.phone,
        f.status,
        query.page,
        query.limit,
        { signal: controller.signal }
      )
      .then((result) => {
        if (controller.signal.aborted) return;
        const records = result.mergedData || [];
        const count =
          Number.isSafeInteger(Number(result.total)) &&
          Number(result.total) >= records.length
            ? Number(result.total)
            : records.length;
        const last = Math.max(1, Math.ceil(count / query.limit));
        if (query.page > last) {
          setQuery((current) => ({ ...current, page: last }));
          return;
        }
        setRows(records);
        setTotal(count);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load candidates. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);
  return {
    filters,
    setFilters,
    query,
    setQuery,
    rows,
    total,
    loading,
    error,
    setError,
    refresh,
    circulars,
    choiceError,
    retryChoices: () => setChoiceRetry((current) => current + 1),
    print,
    setPrint,
  };
}
