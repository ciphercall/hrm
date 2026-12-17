import { useEffect, useState } from "react";
import GuestService from "@/services/GuestService";

// Guest search query থেকে API rows আনে, error/retry এবং pending request সামলায়।
export default function useGuestRows(query) {
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true);
  const [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  // Filter বা retry বদলালে আগের request বাতিল করে নতুন guest list আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new GuestService()
      .getAll(
        query.guestId,
        query.name,
        query.phone,
        query.from,
        query.status,
        query.start,
        query.end,
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load guests. Displayed records have been kept.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);
  return {
    rows,
    loading,
    error,
    setError,
    refresh: () => setRetry((n) => n + 1),
  };
}
