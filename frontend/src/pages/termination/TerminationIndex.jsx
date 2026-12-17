import React, { useState } from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import useTerminationData from "./hooks/useTerminationData";
import useTerminationColumns from "./components/TerminationColumns";
import TerminationControls from "./components/TerminationControls";
import TerminationResults from "./components/TerminationResults";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Termination.css";

// Termination index page-এর filters, approvals, settlement list ও print UI জোড়ে।
export default function TerminationIndex({
  initialPrint = false,
  initialFilters,
}) {
  const model = useTerminationData(initialFilters),
    [print, setPrint] = useState(initialPrint);
  const columns = useTerminationColumns(model.refresh);
  return (
    <div className="circular-workspace employee-workspace termination-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>TERMINATIONS</h1>
          <p>
            Manage employee termination schedules, settlement and approval
            information.
          </p>
        </div>
        <Renderer permissions={[permissions.termination.create]}>
          <Link className="employee-button primary" to="/termination-create">
            <Icon icon="heroicons:plus" />
            Add Termination
          </Link>
        </Renderer>
      </header>
      <TerminationControls model={model} print={print} setPrint={setPrint} />
      <TerminationResults print={print} model={model} columns={columns} />
    </div>
  );
}
