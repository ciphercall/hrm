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
import ContractPaymentService from "@/services/ContractPaymentService";
import SectorService from "@/services/SectorService";
import { normalizeList } from "@/pages/contract-workers/contractFields";
import { Actions, Pdf, StatusCell } from "@/pages/bazar/BazarCommon";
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
const money = (value) =>
  Number.isFinite(Number(value))
    ? Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 })
    : "—";
const sectorNames = (row) =>
  row.sectors
    ?.map((sector) => sector?.name)
    .filter(Boolean)
    .join(", ") || "—";

const paymentPdfColumns = [
  { key: "id", label: "ID", width: "5%", lines: (row) => [display(row.id)] },
  {
    key: "sectors",
    label: "Sector",
    width: "13%",
    lines: (row) => [sectorNames(row)],
  },
  {
    key: "workerType",
    label: "Worker type",
    width: "8%",
    lines: (row) => [display(row.workerType)],
  },
  {
    key: "billingDate",
    label: "Billing date",
    width: "8%",
    lines: (row) => [dateLabel(row.billingDate)],
  },
  {
    key: "workStartDate",
    label: "Work start",
    width: "8%",
    lines: (row) => [dateLabel(row.workStartDate)],
  },
  {
    key: "workEndDate",
    label: "Work end",
    width: "8%",
    lines: (row) => [dateLabel(row.workEndDate)],
  },
  {
    key: "totalMealCost",
    label: "Meal cost",
    width: "8%",
    lines: (row) => [money(row.totalMealCost)],
  },
  {
    key: "totalPayment",
    label: "Payment",
    width: "8%",
    lines: (row) => [money(row.totalPayment)],
  },
  {
    key: "totalOthersPayable",
    label: "Others payable",
    width: "8%",
    lines: (row) => [money(row.totalOthersPayable)],
  },
  {
    key: "totalOthersReceivable",
    label: "Others receivable",
    width: "8%",
    lines: (row) => [money(row.totalOthersReceivable)],
  },
  {
    key: "totalNetPayable",
    label: "Net payable",
    width: "9%",
    lines: (row) => [money(row.totalNetPayable)],
  },
  {
    key: "status",
    label: "Status",
    width: "7%",
    status: true,
    lines: (row) => [display(row.status)],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 98) * 100}%`,
  fontSize: 8,
  headerFontSize: 7,
  paddingHorizontal: 3,
  paddingVertical: 3,
}));

function columnsFor(refresh) {
  return [
    {
      name: "ID",
      width: "5%",
      minWidth: "60px",
      sortable: true,
      selector: (row) => Number(row.id) || 0,
    },
    {
      name: "Sector",
      width: "13%",
      minWidth: "130px",
      sortable: true,
      selector: sectorNames,
      cell: (row) => sectorNames(row),
    },
    {
      name: "Worker type",
      width: "8%",
      minWidth: "95px",
      sortable: true,
      selector: (row) => row.workerType || "",
      cell: (row) => display(row.workerType),
    },
    {
      name: "Billing date",
      width: "8%",
      minWidth: "100px",
      sortable: true,
      selector: (row) => row.billingDate,
      cell: (row) => dateLabel(row.billingDate),
    },
    {
      name: "Work start",
      width: "8%",
      minWidth: "100px",
      sortable: true,
      selector: (row) => row.workStartDate,
      cell: (row) => dateLabel(row.workStartDate),
    },
    {
      name: "Work end",
      width: "8%",
      minWidth: "100px",
      sortable: true,
      selector: (row) => row.workEndDate,
      cell: (row) => dateLabel(row.workEndDate),
    },
    {
      name: "Meal cost",
      width: "8%",
      minWidth: "95px",
      sortable: true,
      selector: (row) => Number(row.totalMealCost) || 0,
      cell: (row) => money(row.totalMealCost),
    },
    {
      name: "Payment",
      width: "8%",
      minWidth: "95px",
      sortable: true,
      selector: (row) => Number(row.totalPayment) || 0,
      cell: (row) => money(row.totalPayment),
    },
    {
      name: "Others payable",
      width: "8%",
      minWidth: "105px",
      sortable: true,
      selector: (row) => Number(row.totalOthersPayable) || 0,
      cell: (row) => money(row.totalOthersPayable),
    },
    {
      name: "Others receivable",
      width: "8%",
      minWidth: "112px",
      sortable: true,
      selector: (row) => Number(row.totalOthersReceivable) || 0,
      cell: (row) => money(row.totalOthersReceivable),
    },
    {
      name: "Net payable",
      width: "9%",
      minWidth: "105px",
      sortable: true,
      selector: (row) => Number(row.totalNetPayable) || 0,
      cell: (row) => <strong>{money(row.totalNetPayable)}</strong>,
    },
    {
      name: "Status",
      width: "7%",
      minWidth: "110px",
      cell: (row) => (
        <StatusCell
          kind="contractualWorkerPayment"
          service={ContractPaymentService}
          details={row}
          onSuccess={refresh}
        />
      ),
    },
    {
      name: "Actions",
      width: "4%",
      minWidth: "72px",
      cell: (row) => (
        <Actions
          row={row}
          kind="contractualWorkerPayment"
          service={ContractPaymentService}
          view={`/contractual-payments-details/${row.id}`}
          onSuccess={refresh}
        />
      ),
    },
  ];
}

export default function ContractualPaymentsIndex() {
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
              label: `${sector.name} (${!!Number(sector.isFarm) ? "Farm" : "Not Farm"})`,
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
    new ContractPaymentService()
      .getAllPaginated(
        { ...query.filters, page: query.page, limit: PAGE_SIZE },
        { signal: controller.signal }
      )
      .then((body) => {
        if (!active) return;
        const result = normalizeList(body);
        const resultRows = result.data || [];
        const countValue =
          result.meta?.total ??
          body?.totalCount ??
          body?.total ??
          resultRows.length;
        const count = Number.isFinite(Number(countValue))
          ? Number(countValue)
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
        setError("Unable to load contractual payments. Please retry.");
        toast.error("Failed to load contractual payments.");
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
  const totals = useMemo(
    () => ({
      mealCost: rows.reduce(
        (sum, row) => sum + (Number(row.totalMealCost) || 0),
        0
      ),
      payment: rows.reduce(
        (sum, row) => sum + (Number(row.totalPayment) || 0),
        0
      ),
      othersPayable: rows.reduce(
        (sum, row) => sum + (Number(row.totalOthersPayable) || 0),
        0
      ),
      othersReceivable: rows.reduce(
        (sum, row) => sum + (Number(row.totalOthersReceivable) || 0),
        0
      ),
      netPayable: rows.reduce(
        (sum, row) => sum + (Number(row.totalNetPayable) || 0),
        0
      ),
    }),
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
      className="circular-workspace employee-workspace employees-index-workspace contractual-page contractual-payments-page"
      style={employeeTheme}
    >
      <header className="circular-page-heading">
        <div>
          <h1>CONTRACTUAL PAYMENTS</h1>
          <p>Review worker payment batches, totals and approval status.</p>
        </div>
        <Renderer permissions={[permissions.contractualWorkerPayment.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/generate-worker-payment"
          >
            <Icon icon="heroicons:plus" /> Generate payment
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find contractual payments"
        fields={fields}
        columns={4}
        loading={loading}
        onSearch={search}
        onReset={reset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={rows} />
            <Renderer
              permissions={[permissions.contractualWorkerPayment.print]}
            >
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
        <Renderer permissions={[permissions.contractualWorkerPayment.print]}>
          <Pdf
            title="Contractual Payment Report"
            filename="contractual-payments.pdf"
            columns={paymentPdfColumns}
            data={rows}
            totalRows={total}
            summarySections={[
              {
                title: "Payment totals on this page",
                inline: true,
                fontSize: 8,
                fields: [
                  { label: "Records", value: rows.length },
                  { label: "Meal cost", value: money(totals.mealCost) },
                  { label: "Payment", value: money(totals.payment) },
                  {
                    label: "Others payable",
                    value: money(totals.othersPayable),
                  },
                  {
                    label: "Others receivable",
                    value: money(totals.othersReceivable),
                  },
                  { label: "Net payable", value: money(totals.netPayable) },
                ],
              },
            ]}
          />
        </Renderer>
      ) : (
        <GlobalTable
          title="Contractual Payment Overview"
          description="Payment periods, sector totals and approval status."
          columns={columns}
          data={rows}
          loading={loading}
          totalRows={total}
          currentPage={query.page}
          rowsPerPage={PAGE_SIZE}
          rowsPerPageOptions={[PAGE_SIZE]}
          onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
          emptyMessage="No contractual payments found. Try adjusting your filters."
          summary={
            <div className="circular-summary">
              <span>
                <strong>{total.toLocaleString()}</strong> Records
              </span>
              <span>
                <strong>{money(totals.payment)}</strong> Payment
              </span>
              <span>
                <strong>{money(totals.mealCost)}</strong> Meal cost
              </span>
              <span>
                <strong>{money(totals.netPayable)}</strong> Net payable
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
