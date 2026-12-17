import React, { useState } from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import useBankListData from "./hooks/useBankListData";
import useBankListColumns from "./components/BankListColumns";
import BankListControls from "./components/BankListControls";
import BankListResults from "./components/BankListResults";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./BankList.css";

// Bank account index-এর route state-কে data, filters ও results components-এ ভাগ করে।
export default function BankListIndex({
  initialPrint = false,
  initialFilters,
}) {
  const model = useBankListData(initialFilters),
    [print, setPrint] = useState(initialPrint);
  const columns = useBankListColumns(model.refresh);
  return (
    <div className="circular-workspace employee-workspace bank-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>BANK LIST</h1>
          <p>Manage employee bank accounts, branches and payment details.</p>
        </div>
        <Renderer permissions={[permissions.bankList.create]}>
          <Link className="employee-button primary" to="/banklist-create">
            <Icon icon="heroicons:plus" />
            Add Bank Account
          </Link>
        </Renderer>
      </header>
      <BankListControls model={model} print={print} setPrint={setPrint} />
      <BankListResults print={print} model={model} columns={columns} />
    </div>
  );
}
