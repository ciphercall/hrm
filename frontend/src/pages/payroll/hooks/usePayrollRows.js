import { useEffect, useState } from "react";
import PayrollService from "@/services/PayrollService";

// Filter ও page অনুযায়ী payroll records এনে server pagination সামলায়।
export default function usePayrollRows(query, page, setPage, limit, retry) {
  const [rows, setRows] = useState([]),
    [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  // নতুন query-তে পুরোনো request abort করে এবং current page-এর records আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new PayrollService()
      .getAll(
        query.employee,
        query.sector,
        query.serviceBill,
        query.status,
        page,
        limit,
        { signal: controller.signal }
      )
      .then((data) => {
        if (controller.signal.aborted) return;
        setRows(data.mergedData || []);
        setTotal(Number(data.total) || 0);
        if (data.total > 0 && page > Math.ceil(data.total / limit))
          setPage(Math.ceil(data.total / limit));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load payrolls. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry, query, page, limit, setPage]);
  return { rows, total, loading, error, setError };
}
