import React from "react";
import ProbationControls from "./components/ProbationControls";
import ProbationResults from "./components/ProbationResults";
import useProbationIncrement from "./hooks/useProbationIncrement";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Increment.css";
import "./ProbationIncrement.css";

// Probation report hook-এর state filters, results এবং print component-এ দেয়।
export default function IncrementProbation(props) {
  const state = useProbationIncrement(props);
  return (
    <div className="circular-workspace employee-workspace">
      <ProbationControls
        fields={state.fields}
        loading={state.loading}
        search={state.search}
        form={state.form}
        setForm={state.setForm}
        sectors={state.sectors}
        setError={state.setError}
        query={state.query}
        refresh={state.refresh}
        csv={state.csv}
        print={state.print}
        setPrint={state.setPrint}
        choiceError={state.choiceError}
        setChoiceRetry={state.setChoiceRetry}
        error={state.error}
        meta={state.meta}
      />
      <ProbationResults
        print={state.print}
        meta={state.meta}
        rows={state.visible}
        pagination={state.pagination}
        summarySections={state.summarySections}
        columns={state.columns}
        loading={state.loading}
        query={state.query}
        setPage={state.setPage}
        limit={state.limit}
        setLimit={state.setLimit}
        sum={state.sum}
      />
    </div>
  );
}
