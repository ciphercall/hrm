import { useEffect, useState } from "react";
import TerminationService from "@/services/TerminationService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { defaults, employeeLabel } from "../terminationFields";

// Termination filters, employee/sector choices এবং list request পরিচালনা করে।
export default function useTerminationData(initialFilters) {
  const [filters, setFilters] = useState(() => initialFilters || defaults()),
    [query, setQuery] = useState(() => initialFilters || defaults());
  const [employees, setEmployees] = useState([]),
    [sectors, setSectors] = useState([]),
    [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0),
    [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  // Employee বা sector lookup-এর যেটুকু সফল হয়েছে সেটি ধরে রাখে, partial failure জানায়।
  useEffect(() => {
    let active = true;
    setChoiceError("");
    Promise.allSettled([
      new EmployeeService().getEmpList(),
      new SectorService().getSecList(),
    ]).then((results) => {
      if (!active) return;
      if (results[0].status === "fulfilled")
        setEmployees(
          (results[0].value || []).map((row) => ({
            value: String(row.id),
            label: employeeLabel({ employee: row }),
          }))
        );
      if (results[1].status === "fulfilled")
        setSectors(
          (results[1].value || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
      if (results.some((result) => result.status === "rejected"))
        setChoiceError("Unable to load employees or sectors.");
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Applied filters অনুযায়ী records fetch করে request cancellation বজায় রাখে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new TerminationService()
      .getAll(
        query.employee,
        query.sector,
        query.type,
        query.status,
        query.start,
        query.end,
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load terminations. Displayed records have been kept."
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
    sectors,
    choiceError,
    retryChoices: () => setChoiceRetry((n) => n + 1),
    rows,
    loading,
    error,
    setError,
    refresh: () => setRetry((n) => n + 1),
  };
}
