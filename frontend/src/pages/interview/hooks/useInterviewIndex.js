import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import InterviewService from "@/services/InterviewService";
import CandidateService from "@/services/CandidateService";
import DesignationService from "@/services/DesignationService";
import { candidateName, statusOptions } from "../interviewFields";

const defaults = () => ({
  interviewId: "",
  candidate: "",
  designation: "",
  status: "",
  start: "",
  end: dayjs().format("YYYY-MM-DD"),
});

// Interview filters, option lists, paginated rows and retry state পরিচালনা করে।
export default function useInterviewIndex() {
  const [filters, setFilters] = useState(defaults),
    [query, setQuery] = useState(() => ({
      filters: defaults(),
      page: 1,
      limit: 50,
    }));
  const [rows, setRows] = useState([]),
    [total, setTotal] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [candidates, setCandidates] = useState([]),
    [designations, setDesignations] = useState([]),
    [optionsError, setOptionsError] = useState(""),
    [optionsRetry, setOptionsRetry] = useState(0),
    [print, setPrint] = useState(false);
  const refresh = useCallback(
    () => setQuery((current) => ({ ...current })),
    []
  );
  // Candidate/designation filter options load করে partial endpoint failure জানায়।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      new CandidateService().getCandidateList(),
      new DesignationService().getAll(),
    ]).then((results) => {
      if (!active) return;
      if (results[0].status === "fulfilled")
        setCandidates(
          (results[0].value || []).map((candidate) => ({
            value: candidate.id,
            label: candidateName({ candidate }),
          }))
        );
      if (results[1].status === "fulfilled")
        setDesignations(
          (results[1].value || []).map((row) => ({
            value: row.id,
            label: [row.name, row.department?.name].filter(Boolean).join(" · "),
          }))
        );
      setOptionsError(
        results.some((result) => result.status === "rejected")
          ? "Some filter choices could not be loaded."
          : ""
      );
    });
    return () => {
      active = false;
    };
  }, [optionsRetry]);
  // Current filter/page query দিয়ে interviews আনে এবং invalid page ঠিক করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const f = query.filters;
    new InterviewService()
      .getAll(
        f.interviewId,
        f.candidate,
        f.designation,
        f.status,
        f.start,
        f.end,
        query.page,
        query.limit,
        { signal: controller.signal }
      )
      .then((result) => {
        if (controller.signal.aborted) return;
        const records = result.mergedData || [];
        const count = Number(result.total ?? records.length);
        const last = Math.max(1, Math.ceil(count / query.limit));
        if (query.page > last) {
          setQuery((current) => ({ ...current, page: last }));
          return;
        }
        setRows(records);
        setTotal(count);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load interviews. Your displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);
  return {
    filters,
    setFilters,
    query,
    setQuery,
    rows,
    total,
    loading,
    error,
    setError,
    candidates,
    designations,
    optionsError,
    retryChoices: () => setOptionsRetry((n) => n + 1),
    print,
    setPrint,
    refresh,
  };
}
