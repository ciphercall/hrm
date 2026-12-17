import { useEffect, useState } from "react";
import LeaveService from "@/services/LeaveService";
import LeaveTypeService from "@/services/LeaveTypeService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";

// Index filter-এর শুরুর মানগুলো এক জায়গায় রাখে।
const defaults = () => ({
  employee: "",
  type: "",
  status: "",
  startDate: "",
  endDate: "",
});

// Leave filters, lookup options, report rows এবং retry states পরিচালনা করে।
export default function useLeaveIndexData(initialFilters, setSelected) {
  const [filters, setFilters] = useState(() => ({
    ...defaults(),
    ...initialFilters,
  }));
  const [query, setQuery] = useState(() => ({
    ...defaults(),
    ...initialFilters,
  }));
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [choices, setChoices] = useState({ employees: [], types: [] }),
    [choiceError, setChoiceError] = useState("");
  const [retry, setRetry] = useState(0),
    [choiceRetry, setChoiceRetry] = useState(0),
    [loadedQuery, setLoadedQuery] = useState(null);
  const refresh = () => setRetry((count) => count + 1);
  const resetFilters = () => {
    setFilters(defaults());
    setQuery(defaults());
  };
  // Active query দিয়ে leaves load করে এবং সফল query-টি summary calculations-এ রাখে।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new LeaveService()
      .getAll(
        query.employee,
        query.type,
        query.status,
        query.startDate,
        query.endDate
      )
      .then((data) => {
        if (!active) return;
        const leaveRows = data || [];
        setRows(leaveRows);
        setLoadedQuery(query);
        // নতুন query-তে আর নেই এমন row selection থেকে বাদ দেয়।
        setSelected((ids) =>
          ids.filter((id) => leaveRows.some((row) => row.id === id))
        );
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load leaves. Existing records are retained."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, retry]);
  // Employee ও leave type options report rows থেকে আলাদা করে fetch করে।
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeFacilityService().getLeaveEmpList(),
      new LeaveTypeService().getAll(),
    ])
      .then(([employees, types]) => {
        if (!active) return;
        setChoices({
          employees: employees.map((row) => ({
            value: String(row.id),
            label: `${row.employeeName} (${row.empId}) · ${row.sectorName}`,
          })),
          types: types.map((row) => ({
            value: String(row.id),
            label: row.lName,
          })),
        });
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load filter choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  return {
    filters,
    setFilters,
    query,
    setQuery,
    resetFilters,
    rows,
    setRows,
    loading,
    error,
    setError,
    choices,
    choiceError,
    loadedQuery,
    refresh,
    retryChoices: () => setChoiceRetry((count) => count + 1),
  };
}
