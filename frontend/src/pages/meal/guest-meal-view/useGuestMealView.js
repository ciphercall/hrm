import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import SectorService, { sectorLabel } from "@/services/SectorService";
import MealService from "@/services/MealService";
import { defaults, validate, normalize } from "../guestMealFields";

// Guest meal view-এর URL filter, dropdown options, report এবং loading state পরিচালনা করি।
export default function useGuestMealView(initialPrint) {
  const [params] = useSearchParams();
  const initial = () =>
    initialPrint
      ? {
          sectorId: params.get("selectedSectorId") || "",
          startDate: params.get("startDate") || defaults().startDate,
          endDate: params.get("endDate") || defaults().endDate,
        }
      : defaults();
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(() => (initialPrint ? initial() : null)),
    [rows, setRows] = useState([]),
    [sectors, setSectors] = useState([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);

  // Sector dropdown-এর options আনি, request failure হলে retry alert রাখি।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((data) => {
        if (active) {
          setSectors(
            (data || []).map((row) => ({
              value: row.id,
              label: sectorLabel(row),
            }))
          );
          setOptionError("");
        }
      })
      .catch(() => {
        if (active) setOptionError("Unable to load sectors. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  // Valid sector/date range দিয়ে guest meal API call করি এবং পুরনো request বাতিল করি।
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
      .GetGuestMealSummery(
        {
          sectorId: query.sectorId,
          start_date: query.startDate,
          end_date: query.endDate,
        },
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) {
          if (data?.success === false) throw Error("Unable to load meals");
          setRows(normalize(data));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load guest meals. Previous records are retained."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);

  // Search-এ date ও sector validation করি; reset-এ default range-এ ফিরে যাই।
  function search() {
    const message = validate(draft);
    if (message) {
      setError(message);
      return;
    }
    setQuery({ ...draft });
    setPrint(false);
  }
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
    sectors,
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
