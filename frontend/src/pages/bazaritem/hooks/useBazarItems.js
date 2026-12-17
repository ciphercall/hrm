import { useEffect, useState } from "react";
import BazarItemService from "@/services/BazarItemService";
import { itemUnits } from "../itemFields";

// Bazar items, draft/applied filters, and refresh errors পরিচালনা করে।
export default function useBazarItems() {
  const [data, setData] = useState([]),
    [draft, setDraft] = useState({ search: "", unit: "" }),
    [query, setQuery] = useState({ search: "", unit: "" });
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(false);
  // Item list load করে; ব্যর্থ হলে existing rows রেখে retry message দেখায়।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new BazarItemService()
      .getAll()
      .then((rows) => {
        if (active) setData(rows || []);
      })
      .catch(() => {
        if (active) setError("Unable to load bazar items. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Query name/ID/note এবং unit অনুযায়ী loaded list locally filter করে।
  const rows = data.filter(
    (row) =>
      (!query.unit || row.unit === query.unit) &&
      [row.id, row.itemName, row.note].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query.search.trim().toLowerCase())
      )
  );
  const units = [
    ...new Set([
      ...itemUnits.map((unit) => unit.value),
      ...data.map((row) => row.unit).filter(Boolean),
    ]),
  ].map((value) => ({ label: value, value }));
  return {
    data,
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    units,
    loading,
    error,
    refresh: () => setRetry((n) => n + 1),
    print,
    setPrint,
  };
}
