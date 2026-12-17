import React, { useCallback, useEffect, useMemo, useState } from "react";
import IncrementService from "@/services/IncrementService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import IncrementIndexControls from "./components/IncrementIndexControls";
import IncrementIndexResults from "./components/IncrementIndexResults";
import createIncrementColumns from "./components/IncrementIndexColumns";
import createIncrementFilterFields from "./components/incrementIndexFilters";
import createIncrementSearch from "./components/incrementIndexSearch";
import { filterDefaults, detailFields } from "./incrementFields";
import { pdfColumns } from "./incrementPdfColumns";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Increment.css";

// Increment list-এর API state, filters এবং display components সংযোগ করে।
export default function IncrementIndex({
  initialPrint = false,
  initialFilters,
}) {
  const [filters, setFilters] = useState(
    () => initialFilters || filterDefaults()
  );
  const [query, setQuery] = useState(() => initialFilters || filterDefaults());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(initialPrint);
  const [retry, setRetry] = useState(0);
  const [employees, setEmployees] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const refresh = useCallback(() => setRetry((current) => current + 1), []);

  // Employee ও sector filter options একসাথে আনে, retry-তে আবার চেষ্টা করে।
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeService().getEmpList(),
      new SectorService().getSecList(),
    ])
      .then(([employeeRows, sectorRows]) => {
        if (!active) return;
        setEmployees(
          (employeeRows || []).map((row) => ({
            value: String(row.id),
            label: `${[row.first_name, row.last_name].filter(Boolean).join(" ")} (${row.emp_id})`,
          }))
        );
        setSectors(
          (sectorRows || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active)
          setChoiceError("Unable to load employee and sector choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // Current query দিয়ে increment records আনে এবং পুরোনো request বাতিল করে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new IncrementService()
      .getAll(
        query.employee,
        query.sector,
        query.status,
        query.start,
        query.end,
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) setRows(data || []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load increments. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry, query]);

  const columns = useMemo(() => createIncrementColumns(refresh), [refresh]);
  const fields = createIncrementFilterFields({
    employees,
    sectors,
    filters,
    setFilters,
  });
  const csv = useMemo(
    () =>
      rows.map((row) =>
        Object.fromEntries([
          ...pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ]),
          ...detailFields.map((field) => [field.label, field.value(row)]),
        ])
      ),
    [rows]
  );

  const search = createIncrementSearch(filters, setError, setQuery);

  return (
    <div className="circular-workspace employee-workspace">
      <IncrementIndexControls
        fields={fields}
        loading={loading}
        search={search}
        refresh={refresh}
        csv={csv}
        print={print}
        setPrint={setPrint}
        setFilters={setFilters}
        setQuery={setQuery}
        setError={setError}
        choiceError={choiceError}
        setChoiceRetry={setChoiceRetry}
        error={error}
      />
      <IncrementIndexResults
        print={print}
        query={query}
        rows={rows}
        columns={columns}
        loading={loading}
      />
    </div>
  );
}
