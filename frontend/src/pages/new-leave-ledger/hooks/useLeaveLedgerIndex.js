import { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import NewLeaveYearService from "@/services/NewLeaveYearService";
import NewLeaveTypeService from "@/services/NewLeaveTypeService";
import NewLeaveLedgerService from "@/services/NewLeaveLedgerService";
import {
  defaults,
  loadAllLedgers,
  requestParams,
  stockPagination,
  validate,
} from "../ledgerFields";

// Leave ledger query, options, selected details, pagination and print state পরিচালনা করে।
export default function useLeaveLedgerIndex(initialFilters, initialPrint) {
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
    [retry, setRetry] = useState(0);
  const [options, setOptions] = useState({ employee: [], year: [], type: [] }),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const [selected, setSelected] = useState(null),
    [print, setPrint] = useState(initialPrint),
    [scope, setScope] = useState("all");
  const [printRows, setPrintRows] = useState([]),
    [printLoading, setPrintLoading] = useState(false),
    [printError, setPrintError] = useState(""),
    [printRetry, setPrintRetry] = useState(0);
  // Employee, leave year, and leave type lookup values পৃথকভাবে load করে।
  useEffect(() => {
    let active = true;
    const keys = ["employee", "year", "type"];
    Promise.allSettled([
      new EmployeeService().getEmpList(),
      new NewLeaveYearService().getAll(),
      new NewLeaveTypeService().getAll(),
    ]).then((results) => {
      if (!active) return;
      const errors = [];
      results.forEach((result, index) => {
        const key = keys[index];
        if (result.status === "rejected") {
          errors.push(key);
          return;
        }
        const list = (result.value || []).map((row) => ({
          value: String(row.id),
          label:
            key === "employee"
              ? [row.emp_id, row.first_name, row.last_name]
                  .filter(Boolean)
                  .join(" ")
              : key === "year"
                ? String(row.year)
                : [row.leaveName, row.code].filter(Boolean).join(" · "),
        }));
        setOptions((current) => ({ ...current, [key]: list }));
      });
      setChoiceError(
        errors.length ? "Unable to load " + errors.join(", ") + " choices." : ""
      );
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Current page load করে এবং refreshed result-এ selected ledger না থাকলে selection সরায়।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new NewLeaveLedgerService()
      .getAllPaginated(requestParams(query, page, limit), {
        signal: controller.signal,
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.data)) throw Error("Invalid ledger response");
        setReport({
          rows: data.data,
          ...stockPagination(data.meta, data.data, page, limit),
          filters: query,
        });
        setSelected((current) =>
          current
            ? data.data.find((row) => row.id === current.id) || null
            : null
        );
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(
            cause?.response?.data?.message ||
              "Unable to load leave ledger. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, limit, retry]);
  // All scope-এ filtered ledger-এর সব page fetch করে এবং print request cancel করে।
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
    loadAllLedgers(
      new NewLeaveLedgerService(),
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
              "Unable to prepare all ledger records."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setPrintLoading(false);
      });
    return () => controller.abort();
  }, [print, scope, report.filters, printRetry, retry]);
  // Date validation পাস করলে query apply করে pagination ও print mode reset করে।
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
    selected,
    setSelected,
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
