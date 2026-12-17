import { useEffect, useState } from "react";
import SingleEmployeeAttendanceDetailsService from "@/services/SingleEmployeeAttendanceDetailsService";
import { requestParams } from "../../teamAttendanceFields";
import { errorText } from "./teamAttendanceRequest";

const service = new SingleEmployeeAttendanceDetailsService();
// Applied query ও pagination অনুযায়ী attendance summary fetch করে।
export default function useTeamAttendanceResult(
  applied,
  page,
  limit,
  retry,
  setSelected
) {
  const [result, setResult] = useState({
    rows: [],
    total: 0,
    page: 1,
    limit: 100,
  });
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  // Paginated response normalize করে selection refresh এবং error state রাখে।
  useEffect(() => {
    if (!applied) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    service
      .fetchTeam(requestParams(applied, page, limit), {
        signal: controller.signal,
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data?.employees))
          throw Error("Invalid attendance response.");
        const rows = data.employees.map((row) => ({
          ...row,
          id: row.employeeId,
        }));
        setResult({
          rows,
          applied,
          total: Number(data.meta?.total ?? rows.length),
          page: Number(data.meta?.page ?? page),
          limit: Number(data.meta?.per_page ?? limit),
        });
        setSelected((current) =>
          current
            ? rows.find((row) => row.employeeId === current.employeeId) || null
            : null
        );
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(errorText(cause) + " Displayed records have been kept.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [applied, page, limit, retry]);
  return { result, loading, error, setError, retry: () => setError("") };
}
