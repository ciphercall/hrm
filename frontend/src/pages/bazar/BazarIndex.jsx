import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import BazarIndexFilters from "./components/BazarIndexFilters";
import BazarOverviewTable from "./components/BazarOverviewTable";
import BazarPrintView from "./components/BazarPrintView";
import useBazarIndex from "./hooks/useBazarIndex";
import { defaults, statuses } from "./bazarFields";
import "./Bazar.css";

// Bazar report-এ applied filter labels-এর জন্য field metadata তৈরি করে।
function filterDefinitions(model) {
  return [
    { key: "bId", label: "Bazar ID" },
    { key: "sectorId", label: "Sector", options: model.sectors },
    { key: "totalAmount", label: "Total amount" },
    { key: "status", label: "Status", options: statuses },
    { key: "startDate", label: "From date" },
    { key: "endDate", label: "To date" },
  ];
}

// Bazar index-এর page shell, create link, filters, errors এবং table/print mode যুক্ত করে।
export default function BazarIndex({ initialPrint = false }) {
  const model = useBazarIndex(initialPrint);
  const fields = filterDefinitions(model);
  return (
    <div className="employee-list-page bazar-workspace">
      <header className="employee-page-heading">
        <div>
          <h1>BAZAR</h1>
          <p>Review purchases, amounts and approvals.</p>
        </div>
        <Renderer permissions={[permissions.bazar.create]}>
          <Link className="employee-button primary" to="/bazar-create">
            + Add bazar
          </Link>
        </Renderer>
      </header>
      <BazarIndexFilters model={model} />
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button onClick={model.retry}>Retry</button>
        </div>
      )}
      {model.print ? (
        <BazarPrintView model={model} fields={fields} />
      ) : (
        <BazarOverviewTable model={model} />
      )}
    </div>
  );
}
