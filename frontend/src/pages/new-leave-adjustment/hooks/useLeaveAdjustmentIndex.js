import { useEffect, useState } from "react";
import NewLeaveAdjustmentService from "@/services/NewLeaveAdjustmentService";
import {
  defaults,
  requestParams,
  loadAllAdjustments,
  stockPagination,
  validate,
} from "../adjustmentFields";
import { loadAdjustmentOptions } from "../adjustmentOptions";

// Adjustment report query, options, pagination, and complete print results load کرتا ہے।
export default function useLeaveAdjustmentIndex(initialFilters, initialPrint) {
  const [draft, setDraft] = useState(() => ({
      ...defaults(),
      ...initialFilters,
    })),
    [query, setQuery] = useState(() => ({ ...defaults(), ...initialFilters }));
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(50),
    [report, setReport] = useState({
      rows: [],
      total: 0,
      page: 1,
      limit: 50,
      filters: null,
    });
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [options, setOptions] = useState({}),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const [print, setPrint] = useState(initialPrint),
    [scope, setScope] = useState("all"),
    [printRows, setPrintRows] = useState([]),
    [printLoading, setPrintLoading] = useState(false),
    [printError, setPrintError] = useState(""),
    [printRetry, setPrintRetry] = useState(0);
  // Existing lookup helper independently retries employee/year/type choices.
  useEffect(() => {
    let active = true;
    loadAdjustmentOptions().then((result) => {
      if (active) {
        setOptions(result.options);
        setChoiceError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Query API থেকে current page rows ও pagination metadata আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new NewLeaveAdjustmentService()
      .getAllPaginated(requestParams(query, page, limit), {
        signal: controller.signal,
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.data))
          throw Error("Invalid adjustment response");
        setReport({
          rows: data.data,
          ...stockPagination(data.meta, data.data, page, limit),
          filters: query,
        });
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(
            cause?.response?.data?.message ||
              "Unable to load leave adjustment. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, limit, retry]);
  // All scope-এ filtered adjustment-এর সব page fetch করে; cancel/retry সমর্থন করে।
  useEffect(() => {
    if (!print || scope !== "all" || !report.filters) {
      setPrintLoading(false);
      setPrintError("");
      return;
    }
    const controller = new AbortController();
    setPrintLoading(true);
    setPrintError("");
    setPrintRows([]);
    loadAllAdjustments(
      new NewLeaveAdjustmentService(),
      report.filters,
      controller.signal
    )
      .then((rows) => {
        if (!controller.signal.aborted) setPrintRows(rows);
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setPrintError(
            cause?.response?.data?.message ||
              cause.message ||
              "Unable to prepare all adjustment records."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setPrintLoading(false);
      });
    return () => controller.abort();
  }, [print, scope, report.filters, printRetry, retry]);
  // Invalid date range হলে query আটকায়, valid হলে first page দিয়ে reload করে।
  function apply(next) {
    const message = validate(next);
    if (message) {
      setError(message);
      return;
    }
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
    setError("");
  }
  return {
    draft,
    setDraft,
    query,
    report,
    page,
    setPage,
    limit,
    setLimit,
    loading,
    error,
    retry: () => setRetry((n) => n + 1),
    options,
    choiceError,
    retryChoices: () => setChoiceRetry((n) => n + 1),
    print,
    setPrint,
    scope,
    setScope,
    printRows,
    printLoading,
    printError,
    retryPrint: () => setPrintRetry((n) => n + 1),
    apply,
  };
}
