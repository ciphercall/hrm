import React from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import AssessmentScopeFields from "./components/AssessmentScopeFields";
import AssessmentQuestionList from "./components/AssessmentQuestionList";
import AssessmentMarksTable from "./components/AssessmentMarksTable";
import useAssessmentResultForm from "./hooks/useAssessmentResultForm";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Results.css";

export default function ResultFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}

function Form({ id }) {
  // Data ও workflow hook থেকে আসে; সব scope ও marks একই পাতায় সাজানো হয়।
  const {
    edit,
    form,
    assessment,
    questions,
    rows,
    setRows,
    loading,
    busy,
    saving,
    ready,
    error,
    retry,
    setRetry,
    keys,
    max,
    choices,
    update,
    reset,
    next,
  } = useAssessmentResultForm(id);
  return (
    <div className="employee-form-page assessment-form result-form result-flat-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit assessment result" : "Add assessment result"}</h1>
          <p>Choose the assessment scope, load eligible employees and enter their marks.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/asmnt-results">
          <span className="back-arrow-icon"><Icon icon="heroicons:arrow-left" /></span>
          Back
        </Link>
      </header>
      <section className="employee-form-content result-flat-content">
        <header>
          <h2>Assessment result details</h2>
          <p>Assessment information and employee marks are managed together.</p>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!ready && (
              <button type="button" onClick={() => setRetry((n) => n + 1)}>
                Retry
              </button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading assessment form…</p>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.assessmentResult.update
                : permissions.assessmentResult.create,
            ]}
          >
            <fieldset disabled={!ready || busy || saving}>
              <section className="result-form-section">
                <h3>Assessment scope</h3>
                <AssessmentScopeFields
                  choices={choices}
                  edit={edit}
                  form={form}
                  assessment={assessment}
                  busy={busy}
                  saving={saving}
                  ready={ready}
                  onChange={update}
                />
              </section>
              {assessment && (
                <section className="result-assessment-summary">
                  <span><strong>Assessment:</strong> {assessment.name || "—"}</span>
                  <span><strong>Period:</strong> {assessment.month || "—"}</span>
                  <span><strong>Total marks:</strong> {assessment.totalMark ?? "—"}</span>
                  <span><strong>Mark per question:</strong> {max ?? "—"}</span>
                  <span><strong>Employees:</strong> {rows.length}</span>
                </section>
              )}
              {rows.length > 0 && (
                <>
                  <AssessmentQuestionList questions={questions} />
                  <AssessmentMarksTable
                    rows={rows}
                    keys={keys}
                    max={max}
                    step={1}
                    saving={saving}
                    onRowsChange={setRows}
                  />
                </>
              )}
              <footer className="employee-form-footer">
                <span>{rows.length ? `${rows.length} employees loaded` : "Load matching employees to enter marks."}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="employee-button primary"
                    disabled={!ready || busy || saving}
                    onClick={next}
                  >
                    {busy ? "Loading employees…" : saving ? "Saving…" : rows.length ? (edit ? "Update result" : "Create result") : "Load employees"}
                  </button>
                  {!edit && (
                    <button
                      type="button"
                      className="employee-button result-reset-button"
                      disabled={!ready || busy || saving}
                      onClick={reset}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </footer>
            </fieldset>
          </Renderer>
        )}
      </section>
    </div>
  );
}
