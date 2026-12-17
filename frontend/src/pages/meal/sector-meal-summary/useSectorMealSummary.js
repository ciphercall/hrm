import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { useSearchParams } from "react-router-dom";
import MealService from "@/services/MealService";
import SectorService from "@/services/SectorService";
import { defaults, period } from "../../bazar/mealCostFields";
import { transform } from "../sectorSummaryFields";

// URL параметр এবং রিপোর্ট state এক জায়গায় রেখে সারাংশ পেজের ডাটা পরিচালনা করি।
export default function useSectorMealSummary(initialPrint) {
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

  // রিপোর্টের sector dropdown পূরণ করি এবং ব্যর্থ হলে retry বার্তা দেখাই।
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

  // নির্বাচিত মাস ও sector অনুযায়ী সারাংশ আনি; আগের ফলাফল error হলে রেখে দিই।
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
      .sectorMealSummary(month, query.sectorId, { signal: controller.signal })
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

  // ভুল/অসম্পূর্ণ filter এ API কল না করে ব্যবহারকারীকে একই filter ঠিক করতে বলি।
  function search(next) {
    if (!next.sectorId || !period(next)) {
      setError("Select a sector, month and year.");
      return;
    }
    setQuery({ ...next });
    setPrint(false);
  }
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
