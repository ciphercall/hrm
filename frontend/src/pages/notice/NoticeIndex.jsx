import React, { useCallback, useEffect, useMemo, useState } from "react";
import NoticeService from "@/services/NoticeService";
import DepartmentService from "@/services/DepartmentService";
import NoticeIndexControls from "./components/NoticeIndexControls";
import NoticeIndexResults from "./components/NoticeIndexResults";
import createNoticeIndexColumns from "./components/noticeIndexColumns";
import createNoticeFilterFields from "./components/noticeIndexFilters";
import { filterDefaults, detailFields, pdfColumns } from "./noticeFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Notice.css";

// Notice list page-এর filters, API data ও screen/print results একত্র করে।
export default function NoticeIndex({ initialPrint = false, initialFilters }) {
  const [filters, setFilters] = useState(
    () => initialFilters || filterDefaults()
  );
  const [query, setQuery] = useState(() => initialFilters || filterDefaults());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(initialPrint);
  const [retry, setRetry] = useState(0);
  const [departments, setDepartments] = useState([]);
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const refresh = useCallback(() => setRetry((current) => current + 1), []);

  // Department select-এর options আলাদাভাবে আনে, যাতে retry-তে notice list refetch না হয়।
  useEffect(() => {
    let active = true;
    new DepartmentService()
      .getAll()
      .then((items) => {
        if (!active) return;
        setDepartments(
          (items || []).map((row) => ({
            value: String(row.id),
            label: row.name,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load department choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // Search criteria দিয়ে notice আনে; নতুন request এলে আগের request বাতিল হয়।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new NoticeService()
      .getAll(
        query.noticeId,
        query.name,
        query.department,
        query.type,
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
          setError("Unable to load notices. Displayed records have been kept.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry, query]);

  const columns = useMemo(() => createNoticeIndexColumns(refresh), [refresh]);
  const fields = createNoticeFilterFields({ departments, filters, setFilters });

  // CSV-তে printable columns-এর সঙ্গে expand করা detail field-ও যোগ করে।
  const csv = useMemo(
    () =>
      rows.map((row) =>
        Object.fromEntries(
          pdfColumns
            .map((column) => [column.label, column.lines(row).join(" · ")])
            .concat(
              detailFields.map((field) => [field.label, field.value(row)])
            )
        )
      ),
    [rows]
  );

  function search() {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("From date must be before or equal to To date.");
      return;
    }
    setError("");
    setQuery({ ...filters });
  }

  return (
    <div className="circular-workspace employee-workspace notice-index-workspace">
      <NoticeIndexControls
        fields={fields}
        loading={loading}
        search={search}
        refresh={refresh}
        csv={csv}
        print={print}
        setPrint={setPrint}
        setFilters={setFilters}
        setQuery={setQuery}
        setError={setError}
        choiceError={choiceError}
        setChoiceRetry={setChoiceRetry}
        error={error}
      />
      <NoticeIndexResults
        print={print}
        query={query}
        rows={rows}
        columns={columns}
        loading={loading}
      />
    </div>
  );
}
