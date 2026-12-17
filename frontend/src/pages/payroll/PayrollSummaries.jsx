import React, { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import usePayrollSummaryData from "./hooks/usePayrollSummaryData";
import usePayrollSummaryColumns from "./components/PayrollSummaryColumns";
import PayrollSummaryFilters from "./components/PayrollSummaryFilters";
import PayrollSummaryResults from "./components/PayrollSummaryResults";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Payroll.css";

// Sector-wise payroll summary list, filtering, totals এবং print mode জোড়ে।
export default function PayrollSummaries({
  initialPrint = false,
  initialFilters,
}) {
  const model = usePayrollSummaryData(initialFilters);
  const [print, setPrint] = useState(initialPrint);
  const columns = usePayrollSummaryColumns();
  return (
    <div className="circular-workspace employee-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>PAYROLL SUMMARIES</h1>
          <p>
            Review sector payroll totals and open employee payrolls for approval
            or updates.
          </p>
        </div>
        <Link to="/payroll" className="employee-button back-arrow-button">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <PayrollSummaryFilters model={model} print={print} setPrint={setPrint} />
      <PayrollSummaryResults
        print={print}
        rows={model.rows}
        columns={columns}
        loading={model.loading}
        query={model.query}
        sectors={model.sectors}
        totals={model.totals}
      />
    </div>
  );
}
