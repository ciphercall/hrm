import { useEffect, useState } from "react";
import LeaveTypeService from "@/services/LeaveTypeService";
import { loadTypeOptions } from "../leaveTypeOptions";
import { defaults, filterTypes } from "../leaveTypeFields";

// Leave types, lookup companies, applied filters, and request retry state fetch کرتا ہے।
export default function useLeaveTypeIndex() {
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [retry, setRetry] = useState(0),
    [draft, setDraft] = useState(defaults),
    [query, setQuery] = useState(defaults);
  const [companies, setCompanies] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0),
    [print, setPrint] = useState(false);
  // API rows load on entry and refresh; request failure keeps displayed rows.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new LeaveTypeService()
      .getAll()
      .then((data) => {
        if (active) setRows(data || []);
      })
      .catch(() => {
        if (active)
          setError(
            "Unable to load leave types. Existing records are retained."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Company choices retry independently from leave type rows.
  useEffect(() => {
    let active = true;
    loadTypeOptions().then((data) => {
      if (active) {
        setCompanies(data.options.companies || []);
        setChoiceError(data.error);
      }
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  return {
    rows,
    loading,
    error,
    retry: () => setRetry((n) => n + 1),
    draft,
    setDraft,
    query,
    setQuery,
    companies,
    choiceError,
    retryChoices: () => setChoiceRetry((n) => n + 1),
    print,
    setPrint,
    filtered: filterTypes(rows, query),
  };
}
