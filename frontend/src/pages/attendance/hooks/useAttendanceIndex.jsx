import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import AttendanceService from "@/services/AttendanceService";
import ShiftService from "@/services/ShiftService";
import SectorService, { sectorLabel } from '@/services/SectorService';
import { fetchSectorAttendance } from "@/services/integration/SectorAttendanceIntegrationService";
import { detailFields, pdfColumns } from "../attendanceFields";

/**
 * Count how many employees actually have a check-in/check-out on each listed
 * day, using the punch feed the write page already trusts.
 *
 * Each row of this list is one sector/day sheet, so the punch source is the
 * sector attendance feed for that day. A failing day leaves the row untouched
 * (punchCount stays null) instead of blocking the whole report.
 */
async function withPunchCounts(rows, signal) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length === 0) return list;

  const enriched = await Promise.all(
    list.map(async (row) => {
      const sectorId = row?.sector?.id ?? row?.sectorId;
      const date = dayjs(row?.date).format("YYYY-MM-DD");

      if (!sectorId || !date || signal.aborted) {
        return { ...row, punchCount: null };
      }

      try {
        const { employees } = await fetchSectorAttendance(sectorId, date, {
          signal,
        });

        const punchCount = (employees || []).reduce((total, employee) => {
          const days = employee?.attendance || [];
          const punched = days.filter((day) => day?.check_in || day?.check_out);
          return total + (punched.length > 0 ? 1 : 0);
        }, 0);

        return { ...row, punchCount };
      } catch (error) {
        return { ...row, punchCount: null };
      }
    })
  );

  return enriched;
}

// attendance list-এর initial params, fetch result, filter choices ও pagination state রাখে।
export default function useAttendanceIndex(initialPrint = false) {
  const [params] = useSearchParams();
  const defaults = () => ({
    shift: "",
    sector: "",
    start: "",
    end: dayjs().format("YYYY-MM-DD"),
  });
  const [filters, setFilters] = useState(() =>
    initialPrint
      ? {
          shift: params.get("filterShift") || "",
          sector: params.get("filterSector") || "",
          start: params.get("start") || "",
          end: params.get("end") || "",
        }
      : defaults()
  );
  const [query, setQuery] = useState(() => ({
    ...filters,
    page: 1,
    limit: 30,
  }));
  const [report, setReport] = useState({ rows: [], total: 0, key: "initial" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(initialPrint);
  const [choices, setChoices] = useState({ shifts: [], sectors: [] });
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);

  // sector এবং shift options parallel-এ আনে, কোনো request fail হলে retry দেখায়।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      new ShiftService().getAll(),
      new SectorService().getAll(),
    ]).then((results) => {
      if (!active) return;
      setChoices((current) => ({
        ...current,
        ...(results[0].status === "fulfilled"
          ? {
              shifts: (results[0].value || []).map((row) => ({
                value: String(row.id),
                label: row.shiftName,
                sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
              })),
            }
          : {}),
        ...(results[1].status === "fulfilled"
          ? {
              sectors: (results[1].value || []).map((row) => ({
                value: String(row.id),
                label: sectorLabel(row),
              })),
            }
          : {}),
      }));
      setChoiceError(
        results.some((result) => result.status === "rejected")
          ? "Some filter choices could not be loaded."
          : ""
      );
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // applied filters বা page বদলালে attendance records আনে এবং পুরনো request abort করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new AttendanceService()
      .getPaginatedResponse(
        query.start,
        query.end,
        query.shift,
        query.sector,
        query.page,
        query.limit,
        { signal: controller.signal }
      )
      .then(async (response) => {
        const result = { rows: response.data, total: response.totalCount };
        if (controller.signal.aborted) return;
        const last = Math.max(1, Math.ceil(result.total / query.limit));
        if (query.page > last) {
          setQuery((current) => ({ ...current, page: last }));
          return;
        }

        // The sheet rows only know present/absent counts. The punches behind
        // them live in new_attendance_requests, so each listed day is enriched
        // with its real punch count — otherwise a day where everyone punched
        // on the mobile app reads as if nothing happened.
        result.rows = await withPunchCounts(result.rows, controller.signal);

        if (!controller.signal.aborted) {
          setReport({ ...result, key: JSON.stringify(query) });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load attendance. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  // current query object-কে copy করে refresh/retry request trigger করে।
  const refresh = useCallback(
    () => setQuery((current) => ({ ...current })),
    []
  );

  // date range valid হলে প্রথম page থেকে search চালায়।
  const search = () => {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("From date must be before or equal to To date.");
      return;
    }
    setQuery({ ...filters, page: 1, limit: query.limit });
  };

  // initial date filter ফিরিয়ে first page-এ query চালায়।
  const reset = () => {
    const next = defaults();
    setFilters(next);
    setQuery({ ...next, page: 1, limit: query.limit });
  };

  // report rows থেকে CSV export-এর cell value তৈরি করে।
  const csv = report.rows.map((row) =>
    Object.fromEntries([
      ...pdfColumns.map((column) => [
        column.label,
        column.lines(row).join(" · "),
      ]),
      ...detailFields.map((field) => [field.label, field.value(row)]),
    ])
  );

  return {
    filters,
    setFilters,
    query,
    setQuery,
    report,
    loading,
    error,
    setError,
    print,
    setPrint,
    choices,
    choiceError,
    setChoiceRetry,
    refresh,
    search,
    reset,
    csv,
  };
}
