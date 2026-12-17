import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BazarDepositService from "@/services/BazarDepositService";
import SectorService from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import { defaults } from "../depositFields";
import { normalizeReport } from "../../bazar/bazarFields";

// Deposit URL filters, lookup options, pagination and retry states fetches.
export default function useBazarDeposits(initialPrint) {
  const [params] = useSearchParams();
  const initial = () => ({
    ...defaults(),
    ...(initialPrint
      ? {
          bazarDepositId: params.get("bazarDepositId") || "",
          departmentId: params.get("filterDepartment") || "",
          sectorId: params.get("filterSector") || "",
          depType: params.get("filterDepType") || "",
          status: (params.get("filterStatus") || "").toLowerCase(),
          startDate: params.get("start") || "",
          endDate: params.get("end") || "",
        }
      : {}),
  });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [report, setReport] = useState({ data: [], total: 0 }),
    [sectors, setSectors] = useState([]),
    [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(50),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  // Sector/department options একসাথে load করে এবং failure-এ retry বার্তা রাখে।
  useEffect(() => {
    let active = true;
    Promise.all([
      new SectorService().getMealProviders(),
      new DepartmentService().getAll(),
    ])
      .then(([sectorRows, depRows]) => {
        if (active) {
          setSectors(sectorRows || []);
          setDepartments(
            (depRows || []).map((row) => ({ label: row.name, value: row.id }))
          );
          setOptionError("");
        }
      })
      .catch(() => {
        if (active)
          setOptionError("Unable to load filter choices. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Query status API format-এ capitalize করে paginated deposit rows আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new BazarDepositService()
      .getAllPaginated(
        {
          ...query,
          status: query.status
            ? query.status.charAt(0).toUpperCase() + query.status.slice(1)
            : "",
          page,
          limit,
        },
        { signal: controller.signal }
      )
      .then((body) => {
        if (!controller.signal.aborted)
          setReport(normalizeReport(body, page, limit));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load deposits. Existing records are retained.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, limit, retry]);
  // Date range valid হলে applied filters বদলে প্রথম page ও table mode সেট করে।
  function search(next) {
    if (next.startDate && next.endDate && next.startDate > next.endDate) {
      setError("From date must be before the to date.");
      return;
    }
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
  }
  return {
    draft,
    setDraft,
    query,
    setQuery,
    report,
    sectors,
    departments,
    loading,
    error,
    optionError,
    setError,
    page,
    setPage,
    limit,
    setLimit,
    refresh: () => setRetry((n) => n + 1),
    print,
    setPrint,
    search,
  };
}
