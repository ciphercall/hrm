import React, { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import useBankPayrollData from "./hooks/useBankPayrollData";
import useBankPayrollColumns from "./components/BankPayrollColumns";
import BankPayrollFilters from "./components/BankPayrollFilters";
import BankPayrollResults from "./components/BankPayrollResults";
import { bankFields } from "./bankPayrollFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Payroll.css";

// Bank payroll report UI-কে data hook, filters ও results component-এর সঙ্গে যুক্ত করে।
export default function BankPayrollSummaries({
  initialPrint = false,
  initialFilters,
}) {
  const model = useBankPayrollData(initialFilters);
  const [print, setPrint] = useState(initialPrint);
  const columns = useBankPayrollColumns();
  return (
    <div className="circular-workspace employee-workspace bank-payroll-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>BANK PAYROLL SUMMARIES</h1>
          <p>Review salary payments, bank accounts and sector totals.</p>
        </div>
        <Link
          to="/payroll-summaries"
          className="employee-button back-arrow-button"
        >
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <BankPayrollFilters model={model} print={print} setPrint={setPrint} />
      <BankPayrollResults print={print} model={model} columns={columns} />
    </div>
  );
}

// পুরোনো import path যেন কাজ করে, তাই bank fields এখান থেকেও export রাখা হয়েছে।
export { bankFields };
