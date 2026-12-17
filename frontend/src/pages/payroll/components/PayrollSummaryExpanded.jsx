import React from "react";
import { detailFields } from "../payrollSummaryFields";

// Expand করলে group-এর সব payroll fields-এর amount দেখায়।
export default function PayrollSummaryExpanded({ data }) {
  return (
    <div className="payroll-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
