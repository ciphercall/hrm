import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import dayjs from "dayjs";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import LetterHead from "@/components/encaps/print/LetterHead";
import WorkerPaymentService from "@/services/WorkerPaymentService";
import "./GenerateWorkerPayment.css";

const columns = [
  "Worker",
  "Worker type",
  "Total present",
  "Total payment",
  "Total meals",
  "Meal cost",
  "Net payable",
  "Other payable",
  "Other receivable",
  "Adjusted payable",
];
const amount = (value) =>
  value == null || value === "" ? "—" : Number(value).toLocaleString();
const workerName = (worker) => {
  if (worker == null) return "—";
  if (typeof worker === "string" || typeof worker === "number")
    return String(worker);
  return (
    worker.name ||
    worker.workerName ||
    worker.conWorkerId ||
    worker.id ||
    "Worker"
  );
};
const normalizeRows = (data) =>
  (Array.isArray(data) ? data : []).map((row) => ({
    ...row,
    othersPayable: row.othersPayable ?? 0,
    othersReceivable: row.othersReceivable ?? 0,
    adjustedPayable:
      row.adjustedPayable ??
      (Number(row.netPayable) || 0) +
        (Number(row.othersPayable) || 0) -
        (Number(row.othersReceivable) || 0),
  }));
const dateLabel = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : "—";

export default function PrintGenerateWorkerPayment() {
  const location = useLocation();
  const [rows, setRows] = useState([]);
  const [workerType, setWorkerType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const state = location.state;
    if (Array.isArray(state?.paymentInput)) {
      setRows(state.paymentInput);
      setWorkerType(state.workerType || "");
      setDateFrom(state.dateFrom || "");
      setDateTo(state.dateTo || "");
      setSectors(state.sectors || []);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const params = new URLSearchParams(location.search);
    const from = params.get("dateFrom") || "";
    const to = params.get("dateTo") || "";
    const type = params.get("workerType") || "";
    const sectorIds = (params.get("sectorIds") || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    setDateFrom(from);
    setDateTo(to);
    setWorkerType(type);
    setLoading(true);
    new WorkerPaymentService()
      .generatePayment(from, to, type, { sectorIds })
      .then((data) => {
        if (active) setRows(normalizeRows(data));
      })
      .catch((reason) => {
        if (active)
          setError(
            reason?.response?.data?.message ||
              reason?.message ||
              "Unable to load the payment report."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [location.search, location.state]);

  const filteredRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          !workerType ||
          String(row.workerType || "").toLowerCase() ===
            workerType.toLowerCase()
      ),
    [rows, workerType]
  );
  const totals = useMemo(
    () =>
      filteredRows.reduce(
        (sum, row) => ({
          present: sum.present + (Number(row.totalPresent) || 0),
          payment: sum.payment + (Number(row.totalPayment) || 0),
          meals: sum.meals + (Number(row.totalMeals) || 0),
          net: sum.net + (Number(row.netPayable) || 0),
          adjusted: sum.adjusted + (Number(row.adjustedPayable) || 0),
        }),
        { present: 0, payment: 0, meals: 0, net: 0, adjusted: 0 }
      ),
    [filteredRows]
  );

  return (
    <main className="worker-payment-print-page">
      <div className="worker-payment-print-toolbar print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="employee-button primary"
        />
        <Link className="employee-button" to="/generate-worker-payment">
          <Icon icon="heroicons:arrow-left" /> Back to generation
        </Link>
      </div>
      <LetterHead />
      <header className="worker-payment-print-heading">
        <div>
          <h1>Contractual worker payment report</h1>
          <p>
            {filteredRows.length} workers · {workerType || "All worker types"} ·{" "}
            Period: {dateLabel(dateFrom)} – {dateLabel(dateTo)}
          </p>
          {!!sectors.length && <p>Sectors: {sectors.join(", ")}</p>}
        </div>
        <span>Printed: {dayjs().format("DD-MM-YYYY")}</span>
      </header>
      {error && <p className="worker-payment-print-message">{error}</p>}
      {loading ? (
        <p className="worker-payment-print-message">Loading payment rows…</p>
      ) : (
        <div className="worker-payment-table-scroll">
          <table className="worker-payment-table print-worker-payment-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, index) => (
                <tr key={row.id ?? row.workerId ?? index}>
                  <td>{workerName(row.worker)}</td>
                  <td>{row.workerType || "—"}</td>
                  <td>{amount(row.totalPresent)}</td>
                  <td>{amount(row.totalPayment)}</td>
                  <td>{amount(row.totalMeals)}</td>
                  <td>{amount(row.mealCost)}</td>
                  <td>{amount(row.netPayable)}</td>
                  <td>{amount(row.othersPayable)}</td>
                  <td>{amount(row.othersReceivable)}</td>
                  <td>{amount(row.adjustedPayable)}</td>
                </tr>
              ))}
              {!filteredRows.length && (
                <tr>
                  <td colSpan={columns.length} className="worker-payment-empty">
                    No payment records found for this filter.
                  </td>
                </tr>
              )}
            </tbody>
            {!!filteredRows.length && (
              <tfoot>
                <tr>
                  <td colSpan={2}>Total</td>
                  <td>{amount(totals.present)}</td>
                  <td>{amount(totals.payment)}</td>
                  <td>{amount(totals.meals)}</td>
                  <td>—</td>
                  <td>{amount(totals.net)}</td>
                  <td>—</td>
                  <td>—</td>
                  <td>{amount(totals.adjusted)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      <div className="worker-payment-print-signatures">
        <span>Prepared by</span>
        <span>Checked by</span>
        <span>Approved by</span>
      </div>
    </main>
  );
}
