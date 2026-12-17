import { useEffect, useState } from "react";
import NewLeavePolicyService from "@/services/NewLeavePolicyService";
import { filterDefaults, params } from "../policyFields";
import { loadPolicyOptions } from "../policyOptions";

// Leave policy তালিকা, filter options, এবং retry state পরিচালনা করে।
export default function usePolicyIndexData() {
  const [draft, setDraft] = useState(filterDefaults),
    [query, setQuery] = useState(filterDefaults);
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [options, setOptions] = useState({}),
    [choiceError, setChoiceError] = useState("");
  const [retry, setRetry] = useState(0),
    [choiceRetry, setChoiceRetry] = useState(0),
    [applied, setApplied] = useState(null);
  const refresh = () => setRetry((value) => value + 1);
  // Lookup data-র জন্য আলাদা retry রাখে, যাতে report reload না করেই options ফেরত আনা যায়।
  useEffect(() => {
    let active = true;
    loadPolicyOptions().then((result) => {
      if (active) {
        setOptions((current) => ({ ...current, ...result.options }));
        setChoiceError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Submitted filters দিয়ে API থেকে records আনে এবং error হলে আগের rows অক্ষত রাখে।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new NewLeavePolicyService()
      .getAll(params(query))
      .then((data) => {
        if (!Array.isArray(data)) throw Error("Invalid policy response.");
        if (active) {
          setRows(data);
          setApplied(query);
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load policies. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, retry]);
  return {
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    loading,
    error,
    options,
    choiceError,
    applied,
    refresh,
    retryChoices: () => setChoiceRetry((value) => value + 1),
  };
}
