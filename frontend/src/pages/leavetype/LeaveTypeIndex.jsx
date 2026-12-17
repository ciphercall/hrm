import React from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import LeaveTypeFilters from "./components/LeaveTypeFilters";
import LeaveTypePrintView from "./components/LeaveTypePrintView";
import LeaveTypeTable from "./components/LeaveTypeTable";
import useLeaveTypeIndex from "./hooks/useLeaveTypeIndex";
import "../employees/css/Employees.css";
import "./LeaveType.css";

// Leave type index page-এ header, filters, request errors, and selected view যুক্ত করে।
export default function LeaveTypeIndex() {
  const model = useLeaveTypeIndex();
  return (
    <div className="employee-list-page leave-type-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE TYPES</h1>
          <p>Manage leave entitlement, payment and balance rules.</p>
        </div>
        <Renderer permissions={[permissions.leaveType.create]}>
          <Link className="employee-button primary" to="/leave-type-create">
            <Icon icon="heroicons:plus" />
            Add leave type
          </Link>
        </Renderer>
      </header>
      <LeaveTypeFilters model={model} />
      {model.choiceError && (
        <div role="alert" className="employee-error">
          {model.choiceError}
          <button onClick={model.retryChoices}>Retry companies</button>
        </div>
      )}
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button onClick={model.retry}>Retry</button>
        </div>
      )}
      {model.print ? (
        <LeaveTypePrintView rows={model.filtered} />
      ) : (
        <LeaveTypeTable model={model} />
      )}
    </div>
  );
}
