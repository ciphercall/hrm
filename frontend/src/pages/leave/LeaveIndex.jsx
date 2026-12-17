import React, { useState } from "react";
import { useReducedMotion } from "framer-motion";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Leave.css";
import LeaveBulkActions from "./components/LeaveBulkActions";
import LeaveIndexFilters from "./components/LeaveIndexFilters";
import LeaveIndexHeader from "./components/LeaveIndexHeader";
import LeaveIndexResults from "./components/LeaveIndexResults";
import useLeaveBulkUpdate from "./hooks/useLeaveBulkUpdate";
import useLeaveIndexData from "./hooks/useLeaveIndexData";
import { yearlyDays } from "./leaveFields";

// Leave index-এ filters, approvals, yearly totals, export এবং print একসাথে যুক্ত করে।
export default function LeaveIndex({ initialPrint = false, initialFilters }) {
  const [selected, setSelected] = useState([]);
  const [print, setPrint] = useState(initialPrint);
  const reducedMotion = useReducedMotion();
  // Data hook একই API query এবং filter-choice flow পরিচালনা করে।
  const model = useLeaveIndexData(initialFilters, setSelected);
  // Bulk status change শেষে rows reload করে, failure হলে failed selection রেখে দেয়।
  const bulkUpdate = useLeaveBulkUpdate(selected, setSelected, model.refresh);
  const years = model.loadedQuery?.employee ? yearlyDays(model.rows) : {};

  return (
    <div className="employee-list-page leave-page">
      <LeaveIndexHeader years={years} />
      <LeaveIndexFilters
        model={model}
        print={print}
        setPrint={setPrint}
        setSelected={setSelected}
      />
      {model.choiceError && (
        <div className="employee-error" role="alert">
          {model.choiceError}
          <button onClick={model.retryChoices}>Retry choices</button>
        </div>
      )}
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button onClick={model.refresh}>Retry</button>
        </div>
      )}
      <LeaveBulkActions
        rows={model.rows}
        selected={selected}
        setSelected={setSelected}
        loading={model.loading}
        onUpdate={bulkUpdate}
        onSuccess={model.refresh}
      />
      <LeaveIndexResults
        print={print}
        reducedMotion={reducedMotion}
        rows={model.rows}
        loading={model.loading}
        selected={selected}
        setSelected={setSelected}
        refresh={model.refresh}
        query={model.query}
      />
    </div>
  );
}
