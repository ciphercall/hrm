import { useEffect, useState } from "react";
import IncrementService from "@/services/IncrementService";
import { paginationOf } from "../probationFields";

// Eligibility query, server pagination এবং server response data পরিচালনা করে।
export default function useProbationRows({
  query,
  page,
  limit,
  retry,
  setPage,
  initialRows,
  initialMeta,
  initialTotal,
}) {
  const [rows, setRows] = useState(initialRows || []);
  const [meta, setMeta] = useState(initialMeta || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({
    total: initialTotal,
    page: 1,
    limit: 100,
  });

  // Query/page change হলে eligible employee আনে ও আগের request বাতিল করে।
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new IncrementService()
      .getEligibleEmployees(
        {
          sectorId: query.sector,
          duration: query.duration,
          lastCount: query.lastCount,
          status: "approved",
          page,
          per_page: limit,
        },
        { signal: controller.signal }
      )
      .then((response) => {
        if (controller.signal.aborted) return;
        setRows(response.data || []);
        setMeta({
          ...query,
          ...response.filters,
          sectorName: query.sectorName,
        });
        const result = paginationOf(response, limit, page);
        setPagination(result);
        if (result.total > 0 && page > Math.ceil(result.total / limit))
          setPage(Math.ceil(result.total / limit));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load eligible employees. Displayed records and proposals have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, limit, retry, setPage]);

  return { rows, meta, loading, error, setError, pagination };
}
