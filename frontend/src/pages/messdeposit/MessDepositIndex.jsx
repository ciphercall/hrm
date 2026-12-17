import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import MessDepositFilters from "./components/MessDepositFilters";
import MessDepositPrint from "./components/MessDepositPrint";
import MessDepositTable from "./components/MessDepositTable";
import useMessDeposits from "./hooks/useMessDeposits";
import { statuses } from "../bazar/bazarFields";
import "./MessDeposit.css";

// Applied filter labels and option names PDF summary-க்காக ஒருங்கிணைக்கிறது.
function reportFields(model) {
  return [
    { key: "messDepositId", label: "Deposit ID" },
    { key: "sectorId", label: "Sector", options: model.sectors },
    { key: "departmentId", label: "Department", options: model.departments },
    { key: "employeeId", label: "Employee", options: model.employees },
    { key: "status", label: "Status", options: statuses },
    { key: "startDate", label: "From date" },
    { key: "endDate", label: "To date" },
  ];
}

// Mess deposit page shell-এ create link, filters, errors, table ও print view যুক্ত করে।
export default function MessDepositIndex({ initialPrint = false }) {
  const model = useMessDeposits(initialPrint);
  const fields = reportFields(model);
  return (
    <div className="employee-list-page bazar-workspace deposit-page">
      <header className="employee-page-heading">
        <div>
          <h1>MESS DEPOSITS</h1>
          <p>Review deposits, withdrawals and approvals.</p>
        </div>
        <Renderer permissions={[permissions.messDeposit.create]}>
          <Link className="employee-button primary" to="/messdeposit-create">
            + Add deposit
          </Link>
        </Renderer>
      </header>
      <MessDepositFilters model={model} />
      {(model.error || model.optionError) && (
        <div role="alert" className="employee-error">
          {model.error || model.optionError}
          <button onClick={model.refresh}>Retry</button>
        </div>
      )}
      {model.print ? (
        <MessDepositPrint model={model} fields={fields} />
      ) : (
        <MessDepositTable model={model} />
      )}
    </div>
  );
}
