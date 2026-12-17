import React, { useCallback, useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import WorkerAttendanceService from "@/services/WorkerAttendanceService";
import SectorService from "@/services/SectorService";
import { normalizeList } from "@/pages/contract-workers/contractFields";
import { Pdf, Actions, StatusCell } from "@/pages/bazar/BazarCommon";
import { employeeTheme } from "@/pages/employees/config/theme";
import "@/pages/employees/css/Employees.css";
import "@/pages/circular/CircularIndex.css";
import "@/pages/contract-workers/Contractual.css";

const PAGE_SIZE = 50;
const workerTypes = [
  "Construction",
  "Plumbing",
  "Cleaning",
  "Woodwork",
  "Maintence",
  "Fertilizer Labour",
  "Painter",
].map((label) => ({ label, value: label.toLowerCase() }));
const statuses = ["Approved", "Declined", "Pending"].map((label) => ({
  label,
  value: label.toLowerCase(),
}));

const defaultFilters = () => ({
  sectorId: "",
  workerType: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
const display = (value) =>
  value == null || value === "" ? "—" : String(value);
const dateLabel = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : "—";

const attendancePdfColumns = [
  { key: "id", label: "ID", width: "6%", lines: (row) => [row.id ?? "—"] },
  {
    key: "sector",
    label: "Sector",
    width: "14%",
    lines: (row) => [row.sector?.name || row.sectorName || "—"],
  },
  {
    key: "date",
    label: "Date",
    width: "11%",
    lines: (row) => [dateLabel(row.cwDate)],
  },
  {
    key: "present",
    label: "Total present",
    width: "9%",
    lines: (row) => [display(row.totalPresent)],
  },
  {
    key: "meals",
    label: "Total meals",
    width: "9%",
    lines: (row) => [display(row.totalMeals)],
  },
  {
    key: "workerType",
    label: "Worker type",
    width: "12%",
    lines: (row) => [display(row.workerType)],
  },
  {
    key: "audit",
    label: "Created / approved",
    width: "14%",
    lines: (row) => [
      `Created: ${row.crBy || "—"}`,
      `Approved: ${row.appBy || "—"}`,
    ],
  },
  {
    key: "paymentStatus",
    label: "Payment status",
    width: "11%",
    lines: (row) => [display(row.paymentStatus)],
  },
  {
    key: "status",
    label: "Status",
    width: "9%",
    status: true,
    lines: (row) => [display(row.status)],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 95) * 100}%`,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));

function columnsFor(refresh) {
  return [
    {
      name: "ID",
      width: "6%",
      minWidth: "72px",
      sortable: true,
      selector: (row) => row.id,
    },
    {
      name: "Sector",
      width: "14%",
      minWidth: "140px",
      sortable: true,
      selector: (row) => row.sector?.name || row.sectorName || "",
      cell: (row) => display(row.sector?.name || row.sectorName),
    },
    {
      name: "Date",
      width: "11%",
      minWidth: "115px",
      sortable: true,
      selector: (row) => row.cwDate,
      cell: (row) => dateLabel(row.cwDate),
    },
    {
      name: "Total present",
      width: "9%",
      minWidth: "105px",
      sortable: true,
      selector: (row) => Number(row.totalPresent) || 0,
    },
    {
      name: "Total meals",
      width: "9%",
      minWidth: "100px",
      sortable: true,
      selector: (row) => Number(row.totalMeals) || 0,
    },
    {
      name: "Worker type",
      width: "12%",
      minWidth: "120px",
      sortable: true,
      selector: (row) => row.workerType || "",
      cell: (row) => display(row.workerType),
    },
    {
      name: "Created / approved",
      width: "14%",
      minWidth: "160px",
      cell: (row) => (
        <div className="employee-cell">
          <small>Created: {display(row.crBy)}</small>
          <small>Approved: {display(row.appBy)}</small>
        </div>
      ),
    },
    {
      name: "Payment status",
      width: "11%",
      minWidth: "115px",
      sortable: true,
      selector: (row) => row.paymentStatus || "",
      cell: (row) => display(row.paymentStatus),
    },
    {
      name: "Status",
      width: "9%",
      minWidth: "110px",
      cell: (row) => (
        <StatusCell
          kind="workerAttendance"
          service={WorkerAttendanceService}
          details={row}
          onSuccess={refresh}
        />
      ),
    },
    {
      name: "Actions",
      width: "5%",
      minWidth: "76px",
      cell: (row) => (
        <Actions
          row={row}
          kind="workerAttendance"
          service={WorkerAttendanceService}
          view={`/worker-attendance-details/${row.id}`}
          edit={`/worker-attendance-update/${row.id}`}
          onSuccess={refresh}
        />
      ),
    },
  ];
}

export default function WorkerAttendanceIndex() {
  const [filters, setFilters] = useState(defaultFilters);
  const [query, setQuery] = useState(() => ({
    filters: defaultFilters(),
    page: 1,
  }));
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [print, setPrint] = useState(false);
  const refresh = useCallback(() => setRetry((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((result) => {
        if (active)
          setSectors(
            (result || []).map((sector) => ({
              label: sector.name,
              value: sector.id,
            }))
          );
      })
      .catch(() => {
        if (active) toast.error("Unable to load sectors.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new WorkerAttendanceService()
      .getAllPaginated(
        { ...query.filters, page: query.page, limit: PAGE_SIZE },
        { signal: controller.signal }
      )
      .then((body) => {
        if (!active) return;
        const normalized = normalizeList(body);
        const resultRows = normalized.data || [];
        const rawTotal =
          normalized.meta?.total ??
          body?.totalCount ??
          body?.total ??
          resultRows.length;
        const count = Number.isFinite(Number(rawTotal))
          ? Number(rawTotal)
          : resultRows.length;
        const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
        setTotal(count);
        if (query.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setRows(resultRows);
      })
      .catch((requestError) => {
        if (
          !active ||
          requestError?.name === "AbortError" ||
          requestError?.code === "ERR_CANCELED"
        )
          return;
        setError("Unable to load worker attendance. Please retry.");
        toast.error("Failed to load worker attendance.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [query, retry]);

  const fields = [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      placeholder: "All sectors",
      options: sectors,
    },
    {
      key: "workerType",
      label: "Worker type",
      type: "select",
      placeholder: "All worker types",
      options: workerTypes,
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statuses,
    },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((field) => ({
    ...field,
    value: filters[field.key],
    onChange: (value) =>
      setFilters((current) => ({ ...current, [field.key]: value })),
  }));

  const columns = useMemo(() => columnsFor(refresh), [refresh]);
  const totalPresent = useMemo(
    () => rows.reduce((sum, row) => sum + (Number(row.totalPresent) || 0), 0),
    [rows]
  );
  const totalMeals = useMemo(
    () => rows.reduce((sum, row) => sum + (Number(row.totalMeals) || 0), 0),
    [rows]
  );
  const search = () => setQuery({ filters: { ...filters }, page: 1 });
  const reset = () => {
    const next = defaultFilters();
    setFilters(next);
    setQuery({ filters: next, page: 1 });
  };

  return (
    <div
      className="circular-workspace employee-workspace employees-index-workspace contractual-page contractual-attendance-page"
      style={employeeTheme}
    >
      <header className="circular-page-heading">
        <div>
          <h1>WORKER ATTENDANCES</h1>
          <p>Review contractual worker attendance, meals and payment status.</p>
        </div>
        <Renderer permissions={[permissions.workerAttendance.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/worker-attendance-create"
          >
            <Icon icon="heroicons:plus" /> Add attendance
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find worker attendances"
        fields={fields}
        columns={4}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={rows} />
            <Renderer permissions={[permissions.workerAttendance.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((value) => !value)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      {print ? (
        <Renderer permissions={[permissions.workerAttendance.print]}>
          <Pdf
            title="Contractual Worker Attendance Report"
            filename="contractual-worker-attendance.pdf"
            columns={attendancePdfColumns}
            data={rows}
            totalRows={total}
            summarySections={[
              {
                title: "Attendance totals",
                fields: [
                  { label: "Records", value: total },
                  { label: "Present", value: totalPresent },
                  { label: "Meals", value: totalMeals },
                ],
              },
            ]}
          />
        </Renderer>
      ) : (
        <GlobalTable
          title="Worker Attendance Overview"
          description="Attendance records, worker type, approval and payment status."
          columns={columns}
          data={rows}
          loading={loading}
          totalRows={total}
          currentPage={query.page}
          rowsPerPage={PAGE_SIZE}
          rowsPerPageOptions={[PAGE_SIZE]}
          onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
          emptyMessage="No worker attendance records found. Try adjusting your filters."
          summary={
            <div className="circular-summary">
              <span>
                <strong>{total}</strong> Records
              </span>
              <span>
                <strong>{totalPresent.toLocaleString()}</strong> Present
              </span>
              <span>
                <strong>{totalMeals.toLocaleString()}</strong> Meals
              </span>
              <span className="circular-summary-scope">
                Current page totals
              </span>
            </div>
          }
        />
      )}
    </div>
  );
}
