import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import SecAttSum from "@/services/sector-att-summary/SecAttSum";
import SectorService, { sectorLabel } from "@/services/SectorService";
import {
  attendanceDates,
  attendanceLabels,
  buildSectorSummary,
  summaryPrintColumns,
} from "../../sectorSummaryFields";
import { sectorSummaryContent } from "../config/sectorSummaryContent";

// Default range পেজ খোলার আগের এক মাস থেকে আজ পর্যন্ত রাখে।
function defaultFilters() {
  return {
    sector: "",
    start: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
    end: dayjs().format("YYYY-MM-DD"),
  };
}

/** Sector attendance report-এর filter state, API request এবং report data সামলায়। */
export default function useSectorAttendanceSummary(initialPrint = false) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState(() =>
    initialPrint
      ? {
          sector: params.get("sectorId") || "",
          start: params.get("startDate") || defaultFilters().start,
          end: params.get("endDate") || defaultFilters().end,
        }
      : defaultFilters()
  );
  const [query, setQuery] = useState(() =>
    initialPrint && filters.sector ? { ...filters } : null
  );
  const [report, setReport] = useState({ rows: [], dates: [], filters: null });
  const [sectors, setSectors] = useState([]);
  const [choicesError, setChoicesError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(initialPrint);

  // Sector dropdown-এর option আনে এবং ব্যর্থ হলে পুনরায় চেষ্টা করার state রাখে।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getAll()
      .then((rows) => {
        if (!active) return;
        setSectors(
          (rows || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
        setChoicesError("");
      })
      .catch(() => {
        if (active) setChoicesError(sectorSummaryContent.sectorLoadError);
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // Search করা range-এর attendance আনে; পুরোনো request cleanup-এ abort হয়।
  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new SecAttSum()
      .getAll(query.sector, query.start, query.end, {
        signal: controller.signal,
      })
      .then((service) => {
        if (controller.signal.aborted) return;
        const dates = attendanceDates(query.start, query.end);
        setReport({
          rows: buildSectorSummary(service.records, dates),
          dates,
          filters: query,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(sectorSummaryContent.attendanceLoadError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  // Sector ও date range যাচাই করে valid filter-গুলো report query হিসেবে প্রয়োগ করে।
  function search() {
    if (!filters.sector) {
      setError(sectorSummaryContent.selectSectorError);
      return;
    }
    if (!attendanceDates(filters.start, filters.end).length) {
      setError(sectorSummaryContent.dateRangeError);
      return;
    }
    setQuery({ ...filters });
  }

  // Report থাকলে একই query পুনরায় চালায়, না থাকলে বর্তমান filter search করে।
  function refresh() {
    if (query) setQuery({ ...query });
    else search();
  }

  // একটি filter input-এর মান বদলায়, অন্য filter-গুলো আগের মতো রাখে।
  function change(key) {
    return (value) => setFilters((current) => ({ ...current, [key]: value }));
  }

  // GlobalFilters-এর প্রয়োজনীয় option, value ও callback তৈরি করে।
  const fields = [
    {
      key: "sector",
      label: sectorSummaryContent.sector,
      type: "select",
      value: filters.sector,
      onChange: change("sector"),
      options: sectors,
      placeholder: sectorSummaryContent.sectorPlaceholder,
    },
    {
      key: "start",
      label: sectorSummaryContent.fromDate,
      type: "date",
      value: filters.start,
      onChange: change("start"),
      max: filters.end,
    },
    {
      key: "end",
      label: sectorSummaryContent.toDate,
      type: "date",
      value: filters.end,
      onChange: change("end"),
      min: filters.start,
    },
  ];

  // Report data এলে তার date headings রাখে; নতুন report না থাকলে filter range নেয়।
  const dates = report.filters
    ? report.dates
    : attendanceDates(filters.start, filters.end);
  const pdfColumns = useMemo(() => summaryPrintColumns(dates), [dates]);
  // Export-এ print column-এর label ও row value ব্যবহার করে CSV record তৈরি করে।
  const csv = useMemo(
    () =>
      report.rows.map((row) =>
        Object.fromEntries(
          pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ])
        )
      ),
    [report.rows, pdfColumns]
  );

  // বর্তমান report-এর প্রতিটি attendance mark-এর মোট সংখ্যা যোগ করে।
  const totals = report.rows.reduce(
    (result, row) => {
      for (const key of Object.keys(attendanceLabels))
        result[key] += row.totals[key];
      return result;
    },
    { P: 0, A: 0, L: 0, H: 0 }
  );
  const sectorName =
    sectors.find((sector) => sector.value === report.filters?.sector)?.label ||
    report.filters?.sector ||
    "";
  const reportTitle = report.filters
    ? `${sectorSummaryContent.printTitle} · ${sectorName} · ${dayjs(report.filters.start).format("DD MMM YYYY")} – ${dayjs(report.filters.end).format("DD MMM YYYY")}`
    : sectorSummaryContent.printTitle;

  // Filter reset করে report, errors, loading ও print mode-কে আগের অবস্থায় ফেরায়।
  function reset() {
    setFilters(defaultFilters());
    setQuery(null);
    setReport({ rows: [], dates: [], filters: null });
    setError("");
    setLoading(false);
    setPrint(false);
  }

  return {
    filters,
    setFilters,
    query,
    setQuery,
    report,
    sectors,
    choicesError,
    retryChoices: () => setChoiceRetry((current) => current + 1),
    loading,
    error,
    setError,
    print,
    setPrint,
    search,
    refresh,
    reset,
    fields,
    dates,
    pdfColumns,
    csv,
    totals,
    reportTitle,
  };
}
