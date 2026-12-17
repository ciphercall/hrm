import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MealService from "@/services/MealService";
import SectorService from "@/services/SectorService";
import { defaults, period } from "../../bazar/mealCostFields";
import { transform } from "../mealCostSummaryFields";

// URL, filter এবং API state সামলাই যাতে report component শুধু প্রদর্শনের কাজ করে।
export default function useMealCostSummary(initialPrint) {
  const [params] = useSearchParams();
  const makeInitial = () => ({
    ...defaults(),
    sectorId: params.get("sectorId") || "",
    ...(initialPrint
      ? {
          month: params.get("month")
            ? String(Number(params.get("month")))
            : defaults().month,
          year: params.get("year") || defaults().year,
        }
      : {}),
  });
  const [draft, setDraft] = useState(makeInitial);
  const [query, setQuery] = useState(() =>
    initialPrint && params.get("sectorId") ? makeInitial() : null
  );
  const [report, setReport] = useState({ headers: [], rows: [] });
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [optionError, setOptionError] = useState("");
  const [retry, setRetry] = useState(0);
  const [print, setPrint] = useState(initialPrint);

  // Sector option লোড করি এবং component বন্ধ হলে অপ্রয়োজনীয় state update থামাই।
  useEffect(() => {
    let active = true;
    new SectorService()
      .options()
      .then((rows) => {
        if (active) {
          setSectors(rows || []);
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

  // বাছাই করা sector/month দিয়ে meal cost summary আনি এবং request cleanup করি।
  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    const month = period(query);
    if (!month || !query.sectorId) {
      setError("Select a sector, month and year.");
      return undefined;
    }
    setLoading(true);
    setError("");
    new MealService()
      .sectorMealCostSummary(month, query.sectorId, {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) setReport(transform(data, month));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load summary. Previous records are retained.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);

  // প্রয়োজনীয় filter না থাকলে search বন্ধ রেখে বিদ্যমান validation message দেখাই।
  function search(next) {
    if (!next.sectorId || !period(next)) {
      setError("Select a sector, month and year.");
      return;
    }
    setQuery({ ...next });
    setPrint(false);
  }
  // মূল filter মানে ফেরত যাই এবং পুরনো ফলাফল clear করি।
  function reset() {
    setDraft({ ...defaults(), sectorId: "" });
    setQuery(null);
    setReport({ headers: [], rows: [] });
    setPrint(false);
    setError("");
  }
  return {
    draft,
    setDraft,
    query,
    report,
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
