import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dayjs from "dayjs";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import EmployeeTransferService from "@/services/EmployeeTransferService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import {
  employeeName,
  statusOptions,
  detailFields,
  pdfColumns,
} from "./transferFields";
import createTransferTableColumns from "./components/TransferTableColumns";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./EmployeeTransfer.css";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const defaults = () => ({
  employee: "",
  sector: "",
  status: "",
  start: "",
  end: dayjs().format("YYYY-MM-DD"),
});
export default function EmployeeTransferIndex({ initialPrint = false }) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState(() =>
    initialPrint
      ? {
          employee: params.get("filterEmployee") || "",
          sector: params.get("filterSector") || "",
          status: params.get("filterStatus") || "",
          start: params.get("start") || "",
          end: params.get("end") || "",
        }
      : defaults()
  );
  const [query, setQuery] = useState(() => ({
      ...filters,
      page: 1,
      limit: 50,
    })),
    [report, setReport] = useState({ rows: [], total: 0, key: "initial" }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [print, setPrint] = useState(initialPrint);
  const [choices, setChoices] = useState({ employees: [], sectors: [] }),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const reduced = useReducedMotion(),
    refresh = useCallback(() => setQuery((current) => ({ ...current })), []);
  // Filter dropdown-এর employee ও sector option parallel-এ লোড করে।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      new EmployeeService().getEmpList(),
      new SectorService().getAll(),
    ]).then((results) => {
      if (!active) return;
      setChoices((current) => ({
        ...current,
        ...(results[0].status === "fulfilled"
          ? {
              employees: (results[0].value || []).map((row) => ({
                value: String(row.id),
                label: `${[row.first_name, row.last_name].filter(Boolean).join(" ")} (${row.emp_id || row.id})`,
              })),
            }
          : {}),
        ...(results[1].status === "fulfilled"
          ? {
              sectors: (results[1].value || []).map((row) => ({
                value: String(row.id),
                label: sectorLabel(row),
                code: row.sectorCode,
              })),
            }
          : {}),
      }));
      setChoiceError(
        results.some((result) => result.status === "rejected")
          ? "Some filter choices could not be loaded."
          : ""
      );
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Filter, page ও page-size বদলালে পুরোনো request বাতিল করে নতুন ফল আনে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new EmployeeTransferService()
      .getPage(
        query.employee,
        query.sector,
        query.status,
        query.start,
        query.end,
        query.page,
        query.limit,
        { signal: controller.signal }
      )
      .then((result) => {
        if (controller.signal.aborted) return;
        const last = Math.max(1, Math.ceil(result.total / query.limit));
        if (query.page > last) {
          setQuery((current) => ({ ...current, page: last }));
          return;
        }
        setReport({ ...result, key: JSON.stringify(query) });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load employee transfers. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);
  // Refresh callback বদলালেই status/action কলাম নতুন callback পায়।
  const columns = useMemo(() => createTransferTableColumns(refresh), [refresh]);
  const fields = [
    ["employee", "Employee", "select", choices.employees],
    ["sector", "Sector", "select", choices.sectors],
    ["status", "Status", "select", statusOptions],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder: `All ${label.toLowerCase()}s`,
    min: key === "end" ? filters.start : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
  const csv = useMemo(
    () =>
      report.rows.map((row) =>
        Object.fromEntries([
          ...pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ]),
          ...detailFields.map((field) => [field.label, field.value(row)]),
        ])
      ),
    [report.rows]
  );
  // Date range ভুল হলে API request না পাঠিয়ে form error দেখায়।
  const search = () => {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("From date must be before or equal to To date.");
      return;
    }
    setQuery({ ...filters, page: 1, limit: query.limit });
  };
  return (
    <div className="circular-workspace employee-workspace transfer-index-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>EMPLOYEE TRANSFERS</h1>
          <p>
            Manage employee destinations, assignments and transfer decisions.
          </p>
        </div>
        <Renderer permissions={[permissions.employeeTransfer.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/employee-transfer-create"
          >
            <Icon icon="heroicons:plus" />
            Add transfer
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find employee transfers"
        fields={fields}
        loading={loading}
        onSearch={search}
        onReset={() => {
          setFilters(defaults());
          setQuery({ ...defaults(), page: 1, limit: query.limit });
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.employeeTransfer.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {choiceError && (
        <div role="alert" className="employee-error">
          {choiceError}
          <button
            type="button"
            onClick={() => setChoiceRetry((current) => current + 1)}
          >
            Retry choices
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={print ? "print" : "table"}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {print ? (
            <Renderer permissions={[permissions.employeeTransfer.print]}>
              <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
                <TablePdfViewer
                  title="Employee Transfer Report"
                  filename="employee-transfers.pdf"
                  columns={pdfColumns}
                  data={report.rows}
                  totalRows={report.total}
                  getRowLabel={employeeName}
                />
              </Suspense>
            </Renderer>
          ) : (
            <GlobalTable
              showColumnTotals
              title="Transfer Overview"
              columns={columns}
              data={report.rows}
              loading={loading}
              totalRows={report.total}
              currentPage={query.page}
              rowsPerPage={query.limit}
              onPageChange={(page) =>
                setQuery((current) => ({ ...current, page }))
              }
              onRowsPerPageChange={(limit) =>
                setQuery((current) => ({ ...current, page: 1, limit }))
              }
              getRowLabel={employeeName}
              summary={
                <>
                  <span>
                    <strong>{report.rows.length}</strong> Transfers on this page
                  </span>
                  <span>
                    <strong>
                      {
                        report.rows.filter(
                          (row) =>
                            String(row.status).toLowerCase() === "approved"
                        ).length
                      }
                    </strong>{" "}
                    Approved
                  </span>
                </>
              }
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
