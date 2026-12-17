import { useEffect, useState } from "react";
import PunishmentService from "@/services/PunishmentService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import { employeeOption, defaults } from "../punishmentFields";

// Punishment list-এর employee options, query records, loading ও retry চালায়।
export default function usePunishmentData(initialFilters) {
  const [filters, setFilters] = useState(() => initialFilters || defaults()),
    [query, setQuery] = useState(() => initialFilters || defaults());
  const [employees, setEmployees] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  // Employee choices load করে এবং choice failure-এ পৃথক retry দেয়।
  useEffect(() => {
    let active = true;
    new EmployeeFacilityService()
      .getLeaveEmpList()
      .then((data) => {
        if (active) {
          setEmployees((data || []).map(employeeOption));
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load employees.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Filter change-এ server data refresh করে previous request বাতিল করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new PunishmentService()
      .getAll(query.employee, query.status, query.start, query.end, {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load punishments. Displayed records have been kept."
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
    choiceError,
    retryChoices: () => setChoiceRetry((n) => n + 1),
    rows,
    loading,
    error,
    setError,
    refresh: () => setRetry((n) => n + 1),
  };
}
