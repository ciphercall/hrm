import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MealService from "@/services/MealService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { defaults } from "../mealFields";
import { normalizeReport } from "../../bazar/bazarFields";

// Meal filters, sector lookup, paginated records, and print mode fetch করে।
export default function useMealIndex(initialPrint) {
  const [params] = useSearchParams();
  const initial = () => ({
    ...defaults(),
    ...(initialPrint
      ? {
          mealId: params.get("filterMealId") || "",
          sectorId: params.get("filterSector") || "",
          status: (params.get("filterStatus") || "").toLowerCase(),
          startDate: params.get("start") || "",
          endDate: params.get("end") || "",
        }
      : {}),
  });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [report, setReport] = useState({ data: [], total: 0 }),
    [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(31),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  const refresh = () => setRetry((n) => n + 1);
  // Sector list fetch করে lookup failure-কে page error হিসেবে প্রকাশ করে।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((data) => {
        if (active)
          setSectors(
            (data || []).map((row) => ({
              value: row.id,
              label: sectorLabel(row),
            }))
          );
      })
      .catch(() => {
        if (active) setError("Unable to load sectors. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Status format normalize করে query/page/limit দিয়ে meal records আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new MealService()
      .getAllPaginated(
        {
          ...query,
          status: query.status
            ? query.status.charAt(0).toUpperCase() + query.status.slice(1)
            : "",
          page,
          limit,
        },
        { signal: controller.signal }
      )
      .then((body) => {
        if (!controller.signal.aborted)
          setReport(normalizeReport(body, page, limit));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load meals. Existing records are retained.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, limit, retry]);
  // Date range valid হলে filters apply করে page reset ও print view বন্ধ করে।
  function search(next) {
    if (next.startDate && next.endDate && next.startDate > next.endDate) {
      setError("From date must be before the to date.");
      return;
    }
    setPage(1);
    setQuery({ ...next });
    setPrint(false);
  }
  return {
    draft,
    setDraft,
    query,
    setQuery,
    report,
    sectors,
    loading,
    error,
    page,
    setPage,
    limit,
    setLimit,
    refresh,
    print,
    setPrint,
    search,
  };
}
