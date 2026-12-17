import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MessDepositService from "@/services/MessDepositService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import DepartmentService from "@/services/DepartmentService";
import { defaults } from "../depositFields";
import { normalizeReport } from "../../bazar/bazarFields";
import { employeeName } from "../depositFields";

// Mess deposit URL filters, options, paginated data and retry states পরিচালনা করে।
export default function useMessDeposits(initialPrint) {
  const [params] = useSearchParams();
  const initial = () => ({
    ...defaults(),
    ...(initialPrint
      ? {
          messDepositId: params.get("messDepositId") || "",
          employeeId: params.get("filterEmployee") || "",
          departmentId: params.get("filterDepartment") || "",
          sectorId: params.get("filterSector") || "",
          tType: params.get("filterDepType") || "",
          status: (params.get("filterStatus") || "").toLowerCase(),
          startDate: params.get("start") || "",
          endDate: params.get("end") || "",
        }
      : {}),
  });
  const [draft, setDraft] = useState(initial),
    [query, setQuery] = useState(initial),
    [report, setReport] = useState({ data: [], total: 0 });
  const [sectors, setSectors] = useState([]),
    [departments, setDepartments] = useState([]),
    [employees, setEmployees] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState("");
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(50),
    [retry, setRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  // Sector, department, employee options-গুলো একসাথে load করে।
  useEffect(() => {
    let active = true;
    Promise.all([
      new SectorService().getSecList(),
      new DepartmentService().getAll(),
      new EmployeeService().getEmpList(),
    ])
      .then(([sectorRows, depRows, empRows]) => {
        if (active) {
          setSectors(
            (sectorRows || []).map((row) => ({
              label: sectorLabel(row),
              value: row.id,
            }))
          );
          setEmployees(
            (empRows || []).map((row) => ({
              label: employeeName({ employee: row }) + " (" + row.emp_id + ")",
              value: row.id,
            }))
          );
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
  // Capitalized status সহ current page deposit records আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new MessDepositService()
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
  // Date range validation শেষে query apply করে pagination/print mode reset করে।
  function search(next) {
    if (next.startDate && next.endDate && next.startDate > next.endDate) {
      setError("From date must be before the to date.");
      return;
    }
    setQuery({ ...next });
    setPage(1);
    setPrint(false);
  }
  async function fetchAllFiltered() {
    const service = new MessDepositService();
    const filters = {
      ...query,
      status: query.status
        ? query.status.charAt(0).toUpperCase() + query.status.slice(1)
        : "",
    };
    const firstBody = await service.getAllPaginated({
      ...filters,
      page: 1,
      limit: 100,
    });
    const firstPage = normalizeReport(firstBody, 1, 100);
    const allRows = [...firstPage.data];
    if (!firstPage.server || allRows.length >= firstPage.total) return allRows;

    const pageCount = Math.ceil(firstPage.total / firstPage.perPage);
    for (let start = 2; start <= pageCount; start += 5) {
      const pageNumbers = Array.from(
        { length: Math.min(5, pageCount - start + 1) },
        (_, index) => start + index
      );
      const pageBodies = await Promise.all(
        pageNumbers.map((pageNumber) =>
          service.getAllPaginated({
            ...filters,
            page: pageNumber,
            limit: firstPage.perPage,
          })
        )
      );
      pageBodies.forEach((body, index) => {
        allRows.push(
          ...normalizeReport(body, pageNumbers[index], firstPage.perPage).data
        );
      });
    }
    return allRows;
  }
  return {
    draft,
    setDraft,
    query,
    setQuery,
    report,
    sectors,
    departments,
    employees,
    loading,
    error,
    optionError,
    page,
    setPage,
    limit,
    setLimit,
    refresh: () => setRetry((n) => n + 1),
    fetchAllFiltered,
    print,
    setPrint,
    search,
  };
}
