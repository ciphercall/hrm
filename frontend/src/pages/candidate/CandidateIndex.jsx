import React from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import CandidateFilters from "./components/CandidateFilters";
import CandidatePrintView from "./components/CandidatePrintView";
import CandidateTable from "./components/CandidateTable";
import useCandidateIndex from "./hooks/useCandidateIndex";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Candidate.css";

// Candidate index-এ URL-seeded filters, errors, table and print mode যুক্ত করে।
export default function CandidateIndex({ initialPrint = false }) {
  const model = useCandidateIndex(initialPrint);
  const reduced = useReducedMotion();
  return (
    <div className="circular-workspace employee-workspace candidate-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>CANDIDATES</h1>
          <p>
            Manage recruitment, qualifications and candidate decisions in one
            place.
          </p>
        </div>
        <Renderer permissions={[permissions.candidate.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/candidate-create"
          >
            <Icon icon="heroicons:plus" />
            Add candidate
          </Link>
        </Renderer>
      </header>
      <CandidateFilters model={model} />
      {model.choiceError && (
        <div role="alert" className="employee-error">
          {model.choiceError}
          <button type="button" onClick={model.retryChoices}>
            Retry choices
          </button>
        </div>
      )}
      {model.error && (
        <div role="alert" className="employee-error">
          {model.error}
          <button
            type="button"
            onClick={model.refresh}
            disabled={model.loading}
          >
            Retry
          </button>
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={model.print ? "print" : "table"}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {model.print ? (
            <CandidatePrintView model={model} />
          ) : (
            <CandidateTable model={model} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
