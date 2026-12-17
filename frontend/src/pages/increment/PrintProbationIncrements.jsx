import React from "react";
import { Link, useLocation } from "react-router-dom";
import IncrementProbation from "./IncrementProbation";
export default function PrintProbationIncrements() {
  const { state } = useLocation();
  return state ? (
    <IncrementProbation
      initialPrint
      initialRows={state.rows || []}
      initialMeta={state.filtersMeta || {}}
      initialTotal={state.totalCount || 0}
    />
  ) : (
    <div className="employee-error">
      Open the probation increment list to prepare your print report.{" "}
      <Link to="/probation-increment">Back to probation increment</Link>
    </div>
  );
}
