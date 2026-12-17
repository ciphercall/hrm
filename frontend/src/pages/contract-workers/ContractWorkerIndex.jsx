import React, { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { useReducedMotion } from "framer-motion";
import { toast } from "react-toastify";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import { normalizeList } from "./contractFields";
import WorkerIndexHeader from "./components/WorkerIndexHeader";
import WorkerSearchPanel from "./components/WorkerSearchPanel";
import WorkerResultsView from "./components/WorkerResultsView";
import { employeeTheme } from "@/pages/employees/config/theme";
import "@/pages/employees/css/Employees.css";
import "../circular/CircularIndex.css";
import "./Contractual.css";

const pageSize = 50;

function defaultFilters() {
  return {
    conWorkerId: "",
    name: "",
    mobile: "",
    workerType: "",
    status: "",
    startDate: "",
    endDate: dayjs().format("YYYY-MM-DD"),
  };
}

export default function ContractWorkerIndex() {
  const [filters, setFilters] = useState(defaultFilters);
  const [query, setQuery] = useState(() => ({ filters: defaultFilters(), page: 1 }));
  const [workers, setWorkers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(false);
  const reducedMotion = useReducedMotion();

  const refresh = useCallback(() => setQuery((current) => ({ ...current })), []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    new ContractualWorkerService()
      .getAllPaginated(
        {
          ...query.filters,
          page: query.page,
        },
        { signal: controller.signal }
      )
      .then((body) => {
        if (!active) return;
        const result = normalizeList(body);
        const rows = result.data || [];
        const rawCount = result.meta?.total ?? body?.totalCount ?? body?.total;
        const count = Number.isFinite(Number(rawCount))
          ? Number(rawCount)
          : rows.length;
        const lastPage = Math.max(1, Math.ceil(count / pageSize));
        setTotal(count);
        if (query.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setWorkers(rows);
      })
      .catch((requestError) => {
        if (!active || requestError?.name === "AbortError" || requestError?.code === "ERR_CANCELED") return;
        setError("Unable to load contractual workers. Please retry.");
        toast.error("Failed to load contractual workers. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [query]);

  const search = () => setQuery({ filters: { ...filters }, page: 1 });
  const reset = () => {
    const next = defaultFilters();
    setFilters(next);
    setQuery({ filters: next, page: 1 });
  };

  return (
    <div
      className="circular-workspace employee-workspace employees-index-workspace contractual-page contractual-workers-page"
      style={employeeTheme}
    >
      <WorkerIndexHeader />
      <WorkerSearchPanel
        filters={filters}
        setFilters={setFilters}
        loading={loading}
        print={print}
        setPrint={setPrint}
        workers={workers}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <WorkerResultsView
        print={print}
        reducedMotion={reducedMotion}
        workers={workers}
        total={total}
        loading={loading}
        page={query.page}
        onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
        onRefresh={refresh}
      />
    </div>
  );
}
