import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./NewLeavePolicy.css";
import PolicyIndexFilters from "./components/PolicyIndexFilters";
import PolicyIndexHeader from "./components/PolicyIndexHeader";
import PolicyOverview from "./components/PolicyOverview";
import PolicyPrintView from "./components/PolicyPrintView";
import usePolicyIndexData from "./hooks/usePolicyIndexData";

// Leave policy index-এর page state, retry messages এবং view mode যুক্ত করে।
export default function NewLeavePolicyIndex() {
  const model = usePolicyIndexData();
  const [print, setPrint] = useState(false);
  const reducedMotion = useReducedMotion();
  // Print report-এ শুধু submit করা filter-গুলোকে human-readable summary হিসেবে দেখায়।
  const fields = [
    ["companyId", "Company", "companies"],
    ["newLeaveTypeId", "Leave type", "leaveTypes"],
    ["scopeType", "Scope", "scopes"],
    ["sectorId", "Sector", "sectors"],
    ["departmentId", "Department", "departments"],
    ["designationId", "Designation", "designations"],
    ["employeeId", "Employee", "employees"],
    ["accrualMethod", "Accrual method", "accruals"],
    ["status", "Status", "statuses"],
    ["active", "Active", "binary"],
    ["onDate", "On date", "date"],
    ["limit", "Record limit", "limits"],
  ].map(([key, label]) => ({ key, label, options: model.options[key] || [] }));
  const summaryFields = model.applied
    ? fields
        .filter(
          (field) => field.key !== "limit" && model.applied[field.key] !== ""
        )
        .map((field) => ({
          label: field.label,
          value:
            field.options.find(
              (option) =>
                String(option.value) === String(model.applied[field.key])
            )?.label || model.applied[field.key],
        }))
    : [];
  const summarySections = summaryFields.length
    ? [{ title: "Applied filters", fields: summaryFields }]
    : [];

  return (
    <div className="employee-list-page policy-page">
      <PolicyIndexHeader />
      <PolicyIndexFilters model={model} print={print} setPrint={setPrint} />
      {model.choiceError && (
        <div role="alert" className="employee-error">
          {model.choiceError}
          <button onClick={model.retryChoices}>Retry choices</button>
        </div>
      )}
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button disabled={model.loading} onClick={model.refresh}>
            Retry
          </button>
        </div>
      )}
      <motion.div
        key={print ? "print" : "table"}
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
      >
        {print ? (
          <PolicyPrintView
            rows={model.rows}
            summarySections={summarySections}
          />
        ) : (
          <PolicyOverview
            rows={model.rows}
            applied={model.applied}
            query={model.query}
            loading={model.loading}
            refresh={model.refresh}
          />
        )}
      </motion.div>
    </div>
  );
}
