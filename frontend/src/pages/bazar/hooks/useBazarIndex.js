import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BazarService from "@/services/BazarService";
import SectorService from "@/services/SectorService";
import { defaults, normalizeReport } from "../bazarFields";

// Bazar filter, URL print defaults, sectors, pagination and request states পরিচালনা করে।
export default function useBazarIndex(initialPrint) {
  const [params] = useSearchParams();
  const initial = () => ({
    ...defaults(),
    ...(initialPrint
      ? {
          bId: params.get("bId") || "",
          sectorId: params.get("filterSector") || "",
          totalAmount: params.get("filterTotalAmount") || "",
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
    [limit, setLimit] = useState(30),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  const refresh = () => setRetry((n) => n + 1);
  // Meal provider sector options page list-এর retry action দিয়েই refresh হয়।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getMealProviders()
      .then((data) => {
        if (active) setSectors(data || []);
      })
      .catch(() => {
        if (active) setError("Unable to load sectors. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Status normalize করে server pagination API-তে query পাঠায়।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new BazarService()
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
          setError("Unable to load bazars. Existing records are retained.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, limit, retry]);
  // Date range valid হলে filter apply করে page one-এ যায়।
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
    setError,
    page,
    setPage,
    limit,
    setLimit,
    retry: refresh,
    print,
    setPrint,
    search,
  };
}
