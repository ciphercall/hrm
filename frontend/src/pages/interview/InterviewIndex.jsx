import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import InterviewFilters from "./components/InterviewFilters";
import InterviewPrintView from "./components/InterviewPrintView";
import InterviewTable from "./components/InterviewTable";
import useInterviewIndex from "./hooks/useInterviewIndex";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Interview.css";

// Interview page shell-এ create link, lookup errors, and selected report view যুক্ত করে।
export default function InterviewIndex() {
  const model = useInterviewIndex();
  const reduced = useReducedMotion();
  return (
    <div className="circular-workspace interview-workspace">
      <header className="employee-page-heading">
        <div>
          <h1 className="interview-page-title">INTERVIEWS</h1>
          <p>Manage candidate interviews, assessments and selection.</p>
        </div>
        <Renderer permissions={[permissions.interview.create]}>
          <Link className="employee-button primary" to="/interview-create">
            <Icon icon="heroicons:plus" />
            Add interview
          </Link>
        </Renderer>
      </header>
      <InterviewFilters model={model} />
      {model.optionsError && (
        <div className="employee-error" role="alert">
          {model.optionsError}
          <button onClick={model.retryChoices}>Retry choices</button>
        </div>
      )}
      {model.error && (
        <div className="employee-error" role="alert">
          {model.error}
          <button onClick={model.refresh} disabled={model.loading}>
            Retry
          </button>
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={model.print ? "print" : "table"}
          initial={{ opacity: 0, y: reduced ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : -8 }}
          transition={{ duration: reduced ? 0 : 0.22 }}
        >
          {model.print ? (
            <InterviewPrintView model={model} />
          ) : (
            <InterviewTable model={model} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
