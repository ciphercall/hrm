import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BazarService from "@/services/BazarService";
import { defaults, period } from "../mealCostFields";

// Month/year report query, validation, loading, print state and result rows পরিচালনা করে।
export default function useMealCostReport(initialPrint) {
  const [params] = useSearchParams();
  const initial = () =>
    initialPrint && params.get("month") && params.get("year")
      ? { month: params.get("month"), year: params.get("year") }
      : defaults();
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [data, setData] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  // Valid period দিয়ে report আনে এবং failed fetch-এ previous result অক্ষত রাখে।
  useEffect(() => {
    const controller = new AbortController(),
      month = period(query);
    if (!month) {
      setError("Select a valid month and year.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    new BazarService()
      .getBazarCosts(month, { signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted)
          setData(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load the meal cost report. Previous records are retained."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);
  // Month/year validation পাস করলে query apply করে print mode বন্ধ করে।
  function search(next) {
    if (!period(next)) {
      setError("Select both a valid month and year.");
      return;
    }
    setQuery({ ...next });
    setPrint(false);
  }
  return {
    draft,
    setDraft,
    query,
    setQuery,
    data,
    loading,
    error,
    refresh: () => setRetry((n) => n + 1),
    print,
    setPrint,
    search,
  };
}
