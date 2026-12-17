import React, { useEffect, useRef, useState } from "react";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Pdf } from "@/pages/contract-workers/ContractCommon";
import {
  text,
  validRange,
  number,
  sectorName,
} from "@/pages/contract-workers/contractFields";
export default function WorkerTrack({ workerId }) {
  const [draft, setDraft] = useState({ dateFrom: "", dateTo: "" }),
    [query, setQuery] = useState(null),
    [rows, setRows] = useState([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [print, setPrint] = useState(false),
    version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
    },
    [workerId]
  );
  async function search(values = draft) {
    if (
      !values.dateFrom ||
      !values.dateTo ||
      !validRange(values.dateFrom, values.dateTo)
    ) {
      setError("Choose a valid date range.");
      return;
    }
    const token = ++version.current;
    setLoading(true);
    setError("");
    try {
      const data = await new ContractualWorkerService().getTrack(
        workerId,
        values.dateFrom,
        values.dateTo
      );
      if (token === version.current) {
        setRows((data || []).filter((row) => row.date !== "Total"));
        setQuery({ ...values });
        setPrint(false);
      }
    } catch {
      if (token === version.current)
        setError("Unable to load history. Existing records are retained.");
    } finally {
      if (token === version.current) setLoading(false);
    }
  }
  const columns = [
      ["date", "Date"],
      ["attendance", "Attendance"],
      ["mealCount", "Meals"],
      ["sectorName", "Sector"],
      ["paymentStatus", "Payment status"],
      ["status", "Attendance status"],
    ],
    cell = (row, key) => (key === "sectorName" ? sectorName(row) : row[key]),
    fields = [
      ["dateFrom", "From date"],
      ["dateTo", "To date"],
    ].map(([key, label]) => ({
      key,
      label,
      type: "date",
      value: draft[key],
      onChange: (value) =>
        setDraft((current) => ({ ...current, [key]: value })),
    }));
  return (
    <section className="contractual-page">
      <GlobalFilters
        title="Find worker history"
        fields={fields}
        loading={loading}
        onSearch={() => search()}
        onRefresh={() => search(query || draft)}
        onReset={() => {
          version.current++;
          setDraft({ dateFrom: "", dateTo: "" });
          setRows([]);
          setQuery(null);
          setLoading(false);
          setPrint(false);
          setError("");
        }}
        actions={
          <Renderer permissions={[permissions.contractualWorker.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              disabled={!query || loading}
              onClick={() => setPrint((value) => !value)}
            >
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        }
      />
      {error && (
        <p className="employee-error" role="alert">
          {error}
        </p>
      )}
      {print ? (
        <Renderer permissions={[permissions.contractualWorker.print]}>
          <Pdf
            title={`Worker History · ${query.dateFrom} – ${query.dateTo}`}
            data={rows}
            filename="worker-history.pdf"
            columns={columns.map(([key, label]) => ({
              key,
              label,
              width: key === "date" ? "25%" : "15%",
              lines: (row) => [text(cell(row, key))],
            }))}
          />
        </Renderer>
      ) : (
        <GlobalTable
          key={JSON.stringify(query)}
          title="Worker History"
          loading={loading}
          data={rows.map((row, index) => ({ ...row, id: index }))}
          columns={columns.map(([key, name]) => ({
            name,
            selector: (row) => cell(row, key),
          }))}
          summary={
            <>
              <span>
                <strong>
                  {rows.reduce((sum, row) => sum + number(row.attendance), 0)}
                </strong>{" "}
                Present
              </span>
              <span>
                <strong>
                  {rows.reduce((sum, row) => sum + number(row.mealCount), 0)}
                </strong>{" "}
                Meals
              </span>
            </>
          }
        />
      )}
    </section>
  );
}
