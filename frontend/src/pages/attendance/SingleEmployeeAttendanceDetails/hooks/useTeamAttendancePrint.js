import { useEffect, useState } from "react";
import SingleEmployeeAttendanceDetailsService from "@/services/SingleEmployeeAttendanceDetailsService";
import { requestParams } from "../../teamAttendanceFields";
import { errorText } from "./teamAttendanceRequest";

const service = new SingleEmployeeAttendanceDetailsService();
// Print mode-এ all scope চাইলে pagination ছাড়া সব matching employee আনে।
export default function useTeamAttendancePrint(print, scope, applied, retry) {
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  // Query বদলালে stale print response বাতিল করে loading/error state আপডেট করে।
  useEffect(() => {
    if (!print || scope !== "all" || !applied) {
      setLoading(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setRows([]);
    service
      .fetchTeamAllPages(requestParams(applied), { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          if (!Array.isArray(data?.employees))
            throw Error("Invalid print response.");
          setRows(data.employees);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(errorText(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [print, scope, applied, retry]);
  return { rows, loading, error };
}
