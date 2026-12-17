import React, { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { useReducedMotion } from "framer-motion";
import { toast } from "react-toastify";
import EmployeeService from "@/services/EmployeeService";
import { employeeContent } from "./config/content";
import { employeeTheme } from "./config/theme";
import EmployeeIndexHeader from "./components/EmployeeIndexHeader";
import EmployeeSearchPanel from "./components/EmployeeSearchPanel";
import EmployeeResultsView from "./components/EmployeeResultsView";
import "./css/Employees.css";
import "../circular/CircularIndex.css";

// API-তে বর্তমান filter-গুলো যে ক্রমে পাঠাতে হয় সেই ক্রমটি ধরে রাখে।
const filterKeys = [
  "emp_id",
  "full_name",
  "phone_number",
  "email",
  "blood_group",
  "status",
  "start",
  "end",
];

/** নতুন filter object তৈরি করে; শেষ তারিখ আজকের দিন দিয়ে শুরু হয়। */
function defaultFilters() {
  return {
    emp_id: "",
    full_name: "",
    phone_number: "",
    email: "",
    blood_group: "",
    status: "",
    start: "",
    end: dayjs().format("YYYY-MM-DD"),
  };
}

/** Pagination, search state এবং employee list load-এর flow পরিচালনা করে। */
export default function EmployeesIndex() {
  const [filters, setFilters] = useState(defaultFilters);
  const [query, setQuery] = useState(() => ({
    filters: defaultFilters(),
    page: 1,
  }));
  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(false);

  // Filter না বদলে query object বদলে বর্তমান table data আবার লোড করে।
  const refresh = useCallback(
    () => setQuery((current) => ({ ...current })),
    []
  );

  // বর্তমান filter/page-এর employee data আনে; query বদলালে পুরোনো request বাতিল করে।
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    new EmployeeService()
      .getPaginatedResponse(
        ...filterKeys.map((key) => query.filters[key]),
        query.page,
        { signal: controller.signal }
      )
      .then((result) => {
        if (!active) return;
        const count = Number(result.totalCount) || 0;
        const lastPage = Math.max(1, Math.ceil(count / 50));
        setTotal(count);
        if (query.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setEmployees(result.data || []);
      })
      .catch(() => {
        if (!active) return;
        setError(employeeContent.loadingError);
        toast.error(employeeContent.loadToast);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [query]);

  // Search submit করলে draft filter প্রয়োগ করে; reset করলে default filter ফেরায়।
  const search = () => setQuery({ filters: { ...filters }, page: 1 });
  const reset = () => {
    const next = defaultFilters();
    setFilters(next);
    setQuery({ filters: next, page: 1 });
  };

  // Device reduced-motion চাইলে table/print transition-এর animation কমায়।
  const reducedMotion = useReducedMotion();

  return (
    <div
      className="circular-workspace employee-workspace employees-index-workspace"
      style={employeeTheme}
    >
      <EmployeeIndexHeader />
      <EmployeeSearchPanel
        filters={filters}
        setFilters={setFilters}
        loading={loading}
        print={print}
        setPrint={setPrint}
        employees={employees}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={refresh} disabled={loading}>
            {employeeContent.retry}
          </button>
        </div>
      )}
      <EmployeeResultsView
        print={print}
        reducedMotion={reducedMotion}
        employees={employees}
        total={total}
        loading={loading}
        page={query.page}
        onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
        onRefresh={refresh}
      />
    </div>
  );
}
