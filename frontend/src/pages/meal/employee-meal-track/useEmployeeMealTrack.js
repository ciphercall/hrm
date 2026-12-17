import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import EmployeeService from "@/services/EmployeeService";
import MealService from "@/services/MealService";
import { defaults, normalize, validate } from "../employeeMealTrackFields";

// Employee options, date filter, loaded records এবং retry/error state একসাথে পরিচালনা করি।
export default function useEmployeeMealTrack(initialPrint) {
  const [params] = useSearchParams();
  const initial = () =>
    initialPrint
      ? {
          employeeId: params.get("employeeId") || "",
          startDate: params.get("startDate") || defaults().startDate,
          endDate: params.get("endDate") || defaults().endDate,
        }
      : defaults();
  const [draft, setDraft] = useState(initial);
  const [query, setQuery] = useState(() => (initialPrint ? initial() : null));
  const [rows, setRows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [optionError, setOptionError] = useState("");
  const [retry, setRetry] = useState(0);
  const [print, setPrint] = useState(initialPrint);

  // dropdown-এর জন্য কর্মীদের নাম ও employee ID-সহ options আনি।
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpFoundList()
      .then((data) => {
        if (active) {
          setEmployees(
            (data || []).map((row) => ({
              value: row.id,
              label:
                [row.first_name, row.last_name].filter(Boolean).join(" ") +
                (row.emp_id ? " (" + row.emp_id + ")" : ""),
            }))
          );
          setOptionError("");
        }
      })
      .catch(() => {
        if (active) setOptionError("Unable to load employees. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  // বৈধ filter এ API call করি এবং আগের request-টি নতুন filter এ বাতিল করি।
  useEffect(() => {
    if (!query) return undefined;
    const message = validate(query);
    if (message) {
      setError(message);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new MealService()
      .getEmployeeMealTrackRecords(
        query.startDate,
        query.endDate,
        query.employeeId,
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) setRows(normalize(data));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load meal track. Previous records are retained.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);

  // search-এর আগে filter validate করি, যাতে অসম্পূর্ণ range দিয়ে request না যায়।
  function search() {
    const message = validate(draft);
    if (message) {
      setError(message);
      return;
    }
    setQuery({ ...draft });
    setPrint(false);
  }
  // default date range-এ ফিরে এসে বর্তমান report clear করি।
  function reset() {
    setDraft(defaults());
    setQuery(null);
    setRows([]);
    setPrint(false);
    setError("");
  }
  return {
    draft,
    setDraft,
    query,
    rows,
    employees,
    loading,
    error,
    optionError,
    retry,
    setRetry,
    print,
    setPrint,
    search,
    reset,
  };
}
