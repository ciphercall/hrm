import { useEffect, useState } from "react";
import BankListService from "@/services/BankListService";
import EmployeeService from "@/services/EmployeeService";
import { defaults, employeeLabel } from "../bankFields";

// Bank account list-এর employee options, query rows এবং retry state দেয়।
export default function useBankListData(initialFilters) {
  const [filters, setFilters] = useState(() => initialFilters || defaults()),
    [query, setQuery] = useState(() => initialFilters || defaults());
  const [employees, setEmployees] = useState([]),
    [rows, setRows] = useState([]);
  const [choiceError, setChoiceError] = useState(""),
    [error, setError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0),
    [retry, setRetry] = useState(0),
    [loading, setLoading] = useState(true);
  // Bank account employee filter-এর choice list retry support-সহ load করে।
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpList()
      .then((data) => {
        if (!active) return;
        setEmployees(
          (data || []).map((row) => ({
            value: String(row.id),
            label: employeeLabel({ employee: row }),
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load employees.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Applied bank filters অনুযায়ী API request এবং stale request cancellation করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new BankListService()
      .getAll(query.employee, query.bank, query.account, query.status, {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load bank accounts. Displayed records have been kept."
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
    employees,
    rows,
    loading,
    error,
    setError,
    choiceError,
    retryChoices: () => setChoiceRetry((n) => n + 1),
    refresh: () => setRetry((n) => n + 1),
  };
}
