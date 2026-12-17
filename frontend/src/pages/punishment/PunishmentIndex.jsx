import React, { useState } from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePunishmentData from "./hooks/usePunishmentData";
import usePunishmentColumns from "./components/PunishmentColumns";
import PunishmentControls from "./components/PunishmentControls";
import PunishmentResults from "./components/PunishmentResults";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Punishment.css";

// Punishment index page-এর data, status actions, filtering ও print mode জোড়ে।
export default function PunishmentIndex({
  initialPrint = false,
  initialFilters,
}) {
  const model = usePunishmentData(initialFilters),
    [print, setPrint] = useState(initialPrint);
  const columns = usePunishmentColumns(model.refresh);
  return (
    <div className="circular-workspace employee-workspace punishment-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>PUNISHMENTS</h1>
          <p>Manage employee offenses, punishment amounts and approvals.</p>
        </div>
        <Renderer permissions={[permissions.punishment.create]}>
          <Link className="employee-button primary" to="/punishment-create">
            <Icon icon="heroicons:plus" />
            Add Punishment
          </Link>
        </Renderer>
      </header>
      <PunishmentControls model={model} print={print} setPrint={setPrint} />
      <PunishmentResults print={print} model={model} columns={columns} />
    </div>
  );
}
