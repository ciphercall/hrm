import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import AttendanceHistoryService from "@/services/AttendanceHistoryService";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";
import useAttendanceHistoryOptions from "./useAttendanceHistoryOptions";
import {
  csvRows,
  defaults,
  requestParams,
  validateFilters,
} from "../attendanceHistoryFields";

/**
 * Filter draft -> applied snapshot -> report, for the attendance history page.
 * Nothing is fetched until the user searches, exactly like the other attendance pages.
 */
export default function useAttendanceHistoryReport() {
  const { user } = useSelector((state) => state.auth);
  const canPrint = new AuthorizationService(user || null).canRender(
    [permissions.attendance.print],
    user?.permissions || []
  );

  const [draft, setDraft] = useState(defaults);
  const [query, setQuery] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(100);
  const [retry, setRetry] = useState(0);

  const { sectors, employees, leaveTypes, employeeLoading, optionsError } =
    useAttendanceHistoryOptions(draft.sectorId, retry);

  const patch = useCallback((key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  }, []);

  const toggleSection = useCallback((key) => {
    setDraft((current) => ({
      ...current,
      sections: { ...current.sections, [key]: !current.sections[key] },
    }));
  }, []);

  const search = useCallback(() => {
    const message = validateFilters(draft);
    if (message) {
      setError(message);
      return;
    }

    setError("");
    setPage(1);
    setQuery({ ...draft });
  }, [draft]);

  const reset = useCallback(() => {
    setDraft(defaults());
    setQuery(null);
    setReport(null);
    setError("");
    setPage(1);
  }, []);

  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();
    setLoading(true);
    setError("");

    new AttendanceHistoryService()
      .getReport(requestParams(query, page, perPage), {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setReport(data);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query, page, perPage, retry]);

  const reload = useCallback(() => setRetry((count) => count + 1), []);

  const csv = useMemo(() => csvRows(report), [report]);

  const meta = report?.meta || null;
  const totalRows = meta?.total || 0;
  const totalPages = meta?.last_page || 1;

  return {
    draft,
    patch,
    toggleSection,
    query,
    report,
    meta,
    loading,
    error: error || optionsError,
    sectors,
    employees,
    leaveTypes,
    employeeLoading,
    page,
    perPage,
    totalRows,
    totalPages,
    setPage,
    setPerPage,
    search,
    reset,
    reload,
    csv,
    canPrint,
  };
}
