import React, { useState } from "react";
import useLedgerRows from "./hooks/useLedgerRows";
import useLedgerEmployees from "./hooks/useLedgerEmployees";
import useLedgerColumns from "./components/LedgerColumns";
import LedgerControls from "./components/LedgerControls";
import LedgerResults from "./components/LedgerResults";
import { defaults } from "./ledgerFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Ledger.css";

// Employee facility ledger-এর applied query, employee choices ও print mode জোড়ে।
export default function EmpFacLedger({ initialPrint = false, initialFilters }) {
  const [filters, setFilters] = useState(() => initialFilters || defaults());
  const [query, setQuery] = useState(() => initialFilters || defaults());
  const [print, setPrint] = useState(initialPrint);
  const model = useLedgerRows(query),
    employeeState = useLedgerEmployees();
  const columns = useLedgerColumns();
  const filterModel = { ...model, filters, setFilters, query, setQuery };
  return (
    <div className="circular-workspace employee-workspace ledger-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>EMPLOYEE FACILITY LEDGER</h1>
          <p>
            Review facility snapshots recorded with employee transfers and
            increments.
          </p>
        </div>
      </header>
      <LedgerControls
        model={filterModel}
        employees={employeeState.employees}
        choiceError={employeeState.error}
        retryChoices={employeeState.retry}
        print={print}
        setPrint={setPrint}
        refresh={model.refresh}
      />
      <LedgerResults
        print={print}
        rows={model.rows}
        columns={columns}
        loading={model.loading}
        query={query}
        employees={employeeState.employees}
      />
    </div>
  );
}
